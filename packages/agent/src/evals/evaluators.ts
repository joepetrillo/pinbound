import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { EvaluationResult, EvaluatorT } from "langsmith/evaluation";
import type { Example, KVMap, Run } from "langsmith/schemas";
import { z } from "zod";

import { applyDemoOverrides } from "../domain/hours-and-phone.ts";
import { createChatModel } from "../infra/model.ts";
import {
  evalScenarioExpectedSchema,
  evalScenarioInputSchema,
  evalTargetOutputSchema,
} from "./dataset.ts";
import { createPinecrestFixture } from "./pinecrest.fixture.ts";

const INLINE_MARKDOWN_PATTERN = /(?:\*\*|__|```)/u;
const BLOCK_MARKDOWN_PATTERN = /^[ \t]*(?:[-*]|#{1,6}) /mu;
const RAW_URL_PATTERN = /(?:https?:\/\/|www\.|\.example\.com)/iu;
const MAX_SPOKEN_WORDS = 95;

interface EvaluatorPayload {
  run: Run;
  example: Example;
  inputs: KVMap;
  outputs: KVMap;
  referenceOutputs?: KVMap;
}

const judgeSchema = z.object({
  pass: z
    .boolean()
    .describe(
      "True if the agent reply satisfies the rubric and stays grounded."
    ),
  score: z
    .number()
    .min(0)
    .max(1)
    .describe(
      "Quality score from 0.0 to 1.0 (1.0 = fully grounded and natural)."
    ),
  reasoning: z
    .string()
    .describe("Brief 1-sentence justification for the score."),
});

const countWords = (text: string) =>
  text
    .trim()
    .split(/\s+/u)
    .filter((word) => word.length > 0).length;

const parseOutput = (raw: KVMap) => {
  const parsed = evalTargetOutputSchema.safeParse(raw);

  if (!parsed.success) {
    return null;
  }

  return parsed.data;
};

const parseExpected = (raw: KVMap | undefined) => {
  const parsed = evalScenarioExpectedSchema.safeParse(raw);

  if (!parsed.success) {
    return null;
  }

  return parsed.data;
};

export const voiceFormattingEvaluator: EvaluatorT = (
  payload: EvaluatorPayload
) => {
  const out = parseOutput(payload.outputs);

  if (out === null) {
    return {
      key: "voice_formatting",
      score: 0,
      comment: "Output payload did not match EvalTargetOutput schema",
    } satisfies EvaluationResult;
  }

  const reply = out.reply.trim();
  const issues: string[] = [];

  if (reply.length === 0) {
    issues.push("Reply is empty");
  }

  if (
    INLINE_MARKDOWN_PATTERN.test(reply) ||
    BLOCK_MARKDOWN_PATTERN.test(reply)
  ) {
    issues.push("Contains markdown formatting unsuitable for TTS");
  }

  if (RAW_URL_PATTERN.test(reply)) {
    issues.push("Contains a raw URL spoken aloud");
  }

  const wordCount = countWords(reply);

  if (wordCount > MAX_SPOKEN_WORDS) {
    issues.push(
      `Too long for voice (${wordCount} words > ${MAX_SPOKEN_WORDS})`
    );
  }

  return {
    key: "voice_formatting",
    score: issues.length === 0 ? 1 : 0,
    comment:
      issues.length === 0
        ? `Voice-ready spoken reply (${wordCount} words)`
        : issues.join("; "),
  } satisfies EvaluationResult;
};

export const toolTrajectoryEvaluator: EvaluatorT = (
  payload: EvaluatorPayload
) => {
  const out = parseOutput(payload.outputs);
  const expected = parseExpected(payload.referenceOutputs);

  if (out === null || expected === null) {
    return {
      key: "tool_trajectory",
      score: 0,
      comment: "Invalid output or referenceOutputs payload",
    } satisfies EvaluationResult;
  }

  const executedSet = new Set(out.toolsExecuted);
  const failures: string[] = [];

  for (const requiredTool of expected.expectedTools ?? []) {
    if (!executedSet.has(requiredTool)) {
      failures.push(`Expected tool "${requiredTool}" to execute`);
    }
  }

  for (const forbiddenTool of expected.forbiddenTools ?? []) {
    if (executedSet.has(forbiddenTool)) {
      failures.push(`Forbidden tool "${forbiddenTool}" executed`);
    }
  }

  if (
    expected.expectTransferRequested !== undefined &&
    out.transferRequested !== expected.expectTransferRequested
  ) {
    failures.push(
      `Expected transferRequested=${String(expected.expectTransferRequested)}, got ${String(out.transferRequested)}`
    );
  }

  if (
    expected.expectSmsSentOrSimulated !== undefined &&
    out.smsSentOrSimulated !== expected.expectSmsSentOrSimulated
  ) {
    failures.push(
      `Expected smsSentOrSimulated=${String(expected.expectSmsSentOrSimulated)}, got ${String(out.smsSentOrSimulated)}`
    );
  }

  if (
    expected.expectCallbackCreated !== undefined &&
    out.callbackCreated !== expected.expectCallbackCreated
  ) {
    failures.push(
      `Expected callbackCreated=${String(expected.expectCallbackCreated)}, got ${String(out.callbackCreated)}`
    );
  }

  return {
    key: "tool_trajectory",
    score: failures.length === 0 ? 1 : 0,
    comment:
      failures.length === 0
        ? `Trajectory matched (executed: [${out.toolsExecuted.join(", ")}])`
        : failures.join("; "),
  } satisfies EvaluationResult;
};

export const factConstraintsEvaluator: EvaluatorT = (
  payload: EvaluatorPayload
) => {
  const out = parseOutput(payload.outputs);
  const expected = parseExpected(payload.referenceOutputs);

  if (out === null || expected === null) {
    return {
      key: "fact_constraints",
      score: 0,
      comment: "Invalid output or referenceOutputs payload",
    } satisfies EvaluationResult;
  }

  const replyLower = out.reply.toLowerCase();
  const failures: string[] = [];

  if (
    expected.mustMentionAny !== undefined &&
    expected.mustMentionAny.length > 0
  ) {
    const matched = expected.mustMentionAny.some((phrase) =>
      replyLower.includes(phrase.toLowerCase())
    );

    if (!matched) {
      failures.push(
        `Reply missed expected fact anchor (any of: ${expected.mustMentionAny.join(", ")})`
      );
    }
  }

  for (const banned of expected.mustNotMention ?? []) {
    if (replyLower.includes(banned.toLowerCase())) {
      failures.push(`Reply contained prohibited phrase "${banned}"`);
    }
  }

  return {
    key: "fact_constraints",
    score: failures.length === 0 ? 1 : 0,
    comment:
      failures.length === 0
        ? "All factual inclusion/exclusion checks passed"
        : failures.join("; "),
  } satisfies EvaluationResult;
};

export const createGroundednessJudgeEvaluator = async (judgeModel?: string) => {
  const baseModel = await createChatModel({
    model: judgeModel,
    maxTokens: 250,
  });

  const judge = baseModel.withStructuredOutput(judgeSchema);

  const evaluator: EvaluatorT = async (payload: EvaluatorPayload) => {
    const parsedInput = evalScenarioInputSchema.safeParse(payload.inputs);
    const out = parseOutput(payload.outputs);
    const expected = parseExpected(payload.referenceOutputs);

    if (!parsedInput.success || out === null || expected === null) {
      return {
        key: "groundedness_and_helpfulness",
        score: 0,
        comment: "Invalid payload passed to groundedness judge",
      } satisfies EvaluationResult;
    }

    const scenarioInput = parsedInput.data;

    const club = createPinecrestFixture({
      transferPhone: scenarioInput.transferPhone,
      dailyStatus: scenarioInput.dailyStatusPatch,
    });

    const [course] = club.courses;

    const effectiveStatus = applyDemoOverrides(
      course.dailyStatus,
      scenarioInput.demoOverrides ?? {}
    );

    const historyBlock =
      scenarioInput.history.length > 0
        ? scenarioInput.history
            .map(
              (turn) =>
                `${turn.role === "caller" ? "Caller" : "Agent"}: ${turn.text}`
            )
            .join("\n")
        : "(First turn of the call)";

    const faqBlock = club.faqs
      .map((faq) => `Q: ${faq.question} A: ${faq.answer}`)
      .join("\n");

    const frostDelayText =
      effectiveStatus.frostDelayUntil === undefined
        ? ""
        : ` until ${effectiveStatus.frostDelayUntil}`;

    const prompt = `GROUND-TRUTH COURSE PROFILE (facts here are TRUE and grounded):
Club: ${club.name} (${club.timezone})
Booking URL Available: ${club.bookingUrl === null ? "No" : "Yes (agent must offer to text it, never read URL aloud)"}
Active Daily Status: open=${String(effectiveStatus.isOpen)}, frostDelay=${String(effectiveStatus.frostDelay)}${frostDelayText}, cartPathOnly=${String(effectiveStatus.cartPathOnly)}, aerification=${String(effectiveStatus.aerification)}, tournamentNote=${effectiveStatus.tournamentNote ?? "none"}, customNote=${effectiveStatus.customNote ?? "none"}
Hours: Mon-Thu 6:30 AM-7:00 PM, Fri 6:30 AM-7:30 PM, Sat 6:00 AM-7:30 PM, Sun 6:00 AM-7:00 PM
Rates:
${course.ratesText}
Policies:
${club.policiesText}
FAQs:
${faqBlock}

PRIOR CONVERSATION HISTORY:
${historyBlock}

CURRENT TURN:
Scenario Category: ${scenarioInput.category}
Channel: ${scenarioInput.channel}
Caller Message: "${scenarioInput.callerMessage}"
Behavioral Rubric: ${expected.rubric}

AGENT OUTPUT:
Spoken Reply: "${out.reply}"
Executed Tools: ${out.toolsExecuted.length > 0 ? out.toolsExecuted.join(", ") : "none"}
Transfer Requested: ${String(out.transferRequested)}
SMS Sent/Simulated: ${String(out.smsSentOrSimulated)}
Callback Created: ${String(out.callbackCreated)}`;

    const judgment = await judge.invoke([
      new SystemMessage(
        "You are a fair, accurate QA evaluator for Pinbound, an AI voice receptionist for a golf pro shop. Judge whether the agent's spoken reply and executed tools satisfy the behavioral rubric, stay strictly grounded in the provided Ground-Truth Course Profile + Prior Conversation History (never penalize real facts from those sections), avoid fabricating unstated facts or tee-time availability, and sound natural for phone audio."
      ),
      new HumanMessage(prompt),
    ]);

    return {
      key: "groundedness_and_helpfulness",
      score: judgment.score,
      comment: judgment.reasoning,
    } satisfies EvaluationResult;
  };

  return evaluator;
};
