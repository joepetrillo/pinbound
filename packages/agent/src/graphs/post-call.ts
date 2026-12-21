import { env } from "node:process";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { getDb } from "@pinbound/db/client";
import { calls } from "@pinbound/db/schema";
import { CALL_INTENTS, CALL_SENTIMENTS } from "@pinbound/db/types";
import type { KnowledgeGap, TranscriptTurn } from "@pinbound/db/types";
import { eq } from "drizzle-orm";
import { Client } from "langsmith";
import { z } from "zod";

import { loadCourseContextById } from "../domain/course-loader.ts";
import { POST_CALL_ANALYSIS_SYSTEM_PROMPT } from "../domain/prompts.ts";
import { createChatModel } from "../infra/model.ts";
import type { CourseContext } from "./state.ts";

export const postCallAnalysisSchema = z.object({
  knowledgeGaps: z.array(
    z.object({
      question: z.string(),
      suggestedFaqQuestion: z.string(),
    })
  ),
  primaryIntent: z.enum(CALL_INTENTS),
  sentiment: z.enum(CALL_SENTIMENTS),
  summary: z
    .string()
    .describe("Concise 1 to 2 sentence summary of the call for staff."),
});

export type PostCallAnalysis = z.infer<typeof postCallAnalysisSchema>;

const replaceValue = <T>(_current: T, next: T) => next;

export const PostCallStateAnnotation = Annotation.Root({
  analysis: Annotation<PostCallAnalysis | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  callId: Annotation<string | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  courseContext: Annotation<CourseContext | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  courseId: Annotation<string>({
    default: () => "",
    reducer: replaceValue,
  }),
  langsmithRunId: Annotation<string | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  logLangSmithFeedback: Annotation<boolean>({
    default: () => true,
    reducer: replaceValue,
  }),
  persistToDb: Annotation<boolean>({
    default: () => true,
    reducer: replaceValue,
  }),
  persisted: Annotation<boolean>({
    default: () => false,
    reducer: replaceValue,
  }),
  transcript: Annotation<TranscriptTurn[]>({
    default: () => [],
    reducer: replaceValue,
  }),
});

export type PostCallState = typeof PostCallStateAnnotation.State;

export type PostCallUpdate = typeof PostCallStateAnnotation.Update;

export interface CreatePostCallGraphOptions {
  model?: string;
}

const formatTranscriptForAnalysis = (transcript: TranscriptTurn[]) => {
  const lines: string[] = [];

  for (const turn of transcript) {
    const speaker = turn.role === "caller" ? "Caller" : "Agent";
    lines.push(`${speaker}: ${turn.text}`);
  }

  return lines.join("\n");
};

const sentimentToScore = (sentiment: PostCallAnalysis["sentiment"]) => {
  if (sentiment === "positive") {
    return 1;
  }

  if (sentiment === "neutral") {
    return 0.5;
  }

  return 0;
};

const persistAndScore = async (state: PostCallState) => {
  const { analysis } = state;

  if (analysis === null) {
    return { persisted: false } satisfies PostCallUpdate;
  }

  const normalizedGaps: KnowledgeGap[] = [];

  for (const gap of analysis.knowledgeGaps) {
    const question = gap.question.trim();
    const suggestedFaqQuestion = gap.suggestedFaqQuestion.trim();

    if (question.length > 0 && suggestedFaqQuestion.length > 0) {
      normalizedGaps.push({
        question,
        suggestedFaqQuestion,
        resolved: false,
      });
    }
  }

  let persisted = false;

  if (state.persistToDb && state.callId !== null && state.callId.length > 0) {
    const db = getDb();
    await db
      .update(calls)
      .set({
        knowledgeGaps: normalizedGaps,
        primaryIntent: analysis.primaryIntent,
        sentiment: analysis.sentiment,
        status: "analyzed",
        summary: analysis.summary,
      })
      .where(eq(calls.id, state.callId));
    persisted = true;
  }

  const hasLangSmithKey =
    env.LANGSMITH_API_KEY !== undefined && env.LANGSMITH_API_KEY.length > 0;

  if (
    state.logLangSmithFeedback &&
    state.langsmithRunId !== null &&
    state.langsmithRunId.length > 0 &&
    hasLangSmithKey
  ) {
    const langsmithClient = new Client();
    const projectName = env.LANGSMITH_PROJECT ?? "pinbound-dev";
    const project = await langsmithClient.readProject({ projectName });

    await Promise.all([
      langsmithClient.createFeedback({
        comment: analysis.summary,
        key: "call_sentiment",
        runId: state.langsmithRunId,
        score: sentimentToScore(analysis.sentiment),
        sessionId: project.id,
        value: analysis.sentiment,
      }),
      langsmithClient.createFeedback({
        comment:
          normalizedGaps.length === 0
            ? "No unanswered static course questions detected."
            : `Detected ${normalizedGaps.length} knowledge gap(s): ${normalizedGaps.map((g) => g.question).join("; ")}`,
        key: "knowledge_gap_free",
        runId: state.langsmithRunId,
        score: normalizedGaps.length === 0 ? 1 : 0,
        sessionId: project.id,
      }),
    ]);
  }

  return { persisted } satisfies PostCallUpdate;
};

export const createPostCallGraph = async (
  options: CreatePostCallGraphOptions = {}
) => {
  const baseModel = await createChatModel({
    maxTokens: 600,
    model: options.model,
  });

  const structuredModel = baseModel.withStructuredOutput(
    postCallAnalysisSchema
  );

  const analyzeTranscript = async (state: PostCallState) => {
    let { courseContext } = state;

    if (courseContext === null && state.courseId.length > 0) {
      courseContext = await loadCourseContextById(state.courseId);
    }

    if (state.transcript.length === 0) {
      return {
        courseContext,
        analysis: {
          knowledgeGaps: [],
          primaryIntent: "other",
          sentiment: "neutral",
          summary: "Call ended before a conversation took place.",
        },
      } satisfies PostCallUpdate;
    }

    const courseName = courseContext?.name ?? "Golf Course Pro Shop";

    const faqList =
      courseContext !== null && courseContext.faqs.length > 0
        ? courseContext.faqs.map((faq) => `- ${faq.question}`).join("\n")
        : "None listed";

    const promptBody = `Course: ${courseName}
Existing FAQ Topics:
${faqList}

Full Call Transcript:
${formatTranscriptForAnalysis(state.transcript)}`;

    const analysis = await structuredModel.invoke([
      new SystemMessage(POST_CALL_ANALYSIS_SYSTEM_PROMPT),
      new HumanMessage(promptBody),
    ]);

    return {
      analysis,
      courseContext,
    } satisfies PostCallUpdate;
  };

  const graph = new StateGraph(PostCallStateAnnotation)
    .addNode("analyzeTranscript", analyzeTranscript)
    .addNode("persistAndScore", persistAndScore)
    .addEdge(START, "analyzeTranscript")
    .addEdge("analyzeTranscript", "persistAndScore")
    .addEdge("persistAndScore", END);

  return graph.compile();
};
