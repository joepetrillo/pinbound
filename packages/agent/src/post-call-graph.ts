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

import { loadCourseContextById } from "./course-loader";
import { createChatModel } from "./model";
import { POST_CALL_ANALYSIS_SYSTEM_PROMPT } from "./prompts";
import type { CourseContext } from "./state";

export const postCallAnalysisSchema = z.object({
  summary: z
    .string()
    .describe("Concise 1 to 2 sentence summary of the call for staff."),
  primaryIntent: z.enum(CALL_INTENTS),
  sentiment: z.enum(CALL_SENTIMENTS),
  knowledgeGaps: z.array(
    z.object({
      question: z.string(),
      suggestedFaqQuestion: z.string(),
    })
  ),
});

export type PostCallAnalysis = z.infer<typeof postCallAnalysisSchema>;

const replaceValue = <T>(_current: T, next: T) => next;

export const PostCallStateAnnotation = Annotation.Root({
  callId: Annotation<string | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  courseId: Annotation<string>({
    reducer: replaceValue,
    default: () => "",
  }),
  courseContext: Annotation<CourseContext | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  transcript: Annotation<TranscriptTurn[]>({
    reducer: replaceValue,
    default: () => [],
  }),
  langsmithRunId: Annotation<string | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  persistToDb: Annotation<boolean>({
    reducer: replaceValue,
    default: () => true,
  }),
  logLangSmithFeedback: Annotation<boolean>({
    reducer: replaceValue,
    default: () => true,
  }),
  analysis: Annotation<PostCallAnalysis | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  persisted: Annotation<boolean>({
    reducer: replaceValue,
    default: () => false,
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

  const normalizedGaps: KnowledgeGap[] = analysis.knowledgeGaps.map((gap) => ({
    question: gap.question,
    suggestedFaqQuestion: gap.suggestedFaqQuestion,
    resolved: false,
  }));

  let persisted = false;

  if (state.persistToDb && state.callId !== null && state.callId.length > 0) {
    const db = getDb();
    await db
      .update(calls)
      .set({
        status: "analyzed",
        summary: analysis.summary,
        primaryIntent: analysis.primaryIntent,
        sentiment: analysis.sentiment,
        knowledgeGaps: normalizedGaps,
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
        runId: state.langsmithRunId,
        sessionId: project.id,
        key: "call_sentiment",
        score: sentimentToScore(analysis.sentiment),
        value: analysis.sentiment,
        comment: analysis.summary,
      }),
      langsmithClient.createFeedback({
        runId: state.langsmithRunId,
        sessionId: project.id,
        key: "knowledge_gap_free",
        score: normalizedGaps.length === 0 ? 1 : 0,
        comment:
          normalizedGaps.length === 0
            ? "No unanswered static course questions detected."
            : `Detected ${normalizedGaps.length} knowledge gap(s): ${normalizedGaps.map((g) => g.question).join("; ")}`,
      }),
    ]);
  }

  return { persisted } satisfies PostCallUpdate;
};

export const createPostCallGraph = async (
  options: CreatePostCallGraphOptions = {}
) => {
  const baseModel = await createChatModel({
    model: options.model,
    maxTokens: 600,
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
          summary: "Call ended before a conversation took place.",
          primaryIntent: "other",
          sentiment: "neutral",
          knowledgeGaps: [],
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
