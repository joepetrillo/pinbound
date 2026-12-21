import type {
  CallActions,
  CallChannel,
  CallIntent,
  CallSentiment,
  KnowledgeGap,
  LatencyMetrics,
  TranscriptTurn,
} from "@pinbound/shared/types";
import { eq } from "drizzle-orm";

import { getDb } from "../client.ts";
import { calls } from "../schema.ts";

export const createActiveCall = async (input: {
  courseId: string;
  livekitRoomName: string;
  channel: CallChannel;
  callerPhone: string | null;
}) => {
  const inserted = await getDb()
    .insert(calls)
    .values({ ...input, status: "active" })
    .returning({ id: calls.id });

  const created = inserted.at(0);

  if (created === undefined) {
    throw new Error("Failed to insert active call record into Neon.");
  }

  return created.id;
};

export const saveCompletedCall = async (
  callId: string,
  values: {
    endedAt: Date;
    durationSeconds: number;
    transcript: TranscriptTurn[];
    actionsTaken: CallActions;
    latencyMetrics: LatencyMetrics;
    langsmithRunId: string | null;
  }
) => {
  await getDb()
    .update(calls)
    .set({ ...values, status: "completed" })
    .where(eq(calls.id, callId));
};

export const saveCallAnalysis = async (
  callId: string,
  values: {
    summary: string;
    primaryIntent: CallIntent;
    sentiment: CallSentiment;
    knowledgeGaps: KnowledgeGap[];
  }
) => {
  await getDb()
    .update(calls)
    .set({ ...values, status: "analyzed" })
    .where(eq(calls.id, callId));
};
