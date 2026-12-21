import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";
import type { RemoteParticipant } from "@livekit/rtc-node";
import {
  loadCourseContextById,
  loadCourseContextBySlug,
} from "@pinbound/agent/course-loader";
import { normalizePhoneToE164 } from "@pinbound/agent/hours-and-phone";
import { createPostCallGraph } from "@pinbound/agent/post-call-graph";
import type { CourseContext, DemoOverrides } from "@pinbound/agent/state";
import { getDb } from "@pinbound/db/client";
import { calls, courses } from "@pinbound/db/schema";
import { CALL_CHANNELS } from "@pinbound/db/types";
import type {
  CallActions,
  CallChannel,
  LatencyMetrics,
  TranscriptTurn,
} from "@pinbound/db/types";
import { eq } from "drizzle-orm";
import { z } from "zod";

const DEMO_COURSE_SLUG = "pinecrest-golf-club";

const roomMetadataSchema = z.object({
  courseId: z.string().optional(),
  courseSlug: z.string().optional(),
  channel: z.enum(CALL_CHANNELS).optional(),
  demoOverrides: z
    .object({
      frostDelay: z.boolean().optional(),
      frostDelayUntil: z.string().max(40).optional(),
      cartPathOnly: z.boolean().optional(),
      afterHours: z.boolean().optional(),
    })
    .optional(),
});

export interface ResolvedCallSession {
  courseContext: CourseContext;
  channel: CallChannel;
  callerPhone: string | null;
  initialDemoOverrides: DemoOverrides;
}

const parseRoomMetadata = (rawMetadata: string | undefined) => {
  if (rawMetadata === undefined || rawMetadata.trim().length === 0) {
    return null;
  }

  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(rawMetadata);
  } catch {
    return null;
  }

  const parsed = roomMetadataSchema.safeParse(parsedJson);

  return parsed.success ? parsed.data : null;
};

const loadCourseByPinboundPhone = async (pinboundPhoneE164: string) => {
  const db = getDb();

  const rows = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.pinboundPhone, pinboundPhoneE164))
    .limit(1);

  const match = rows.at(0);

  if (match === undefined) {
    return null;
  }

  return await loadCourseContextById(match.id);
};

const loadDemoFallbackCourse = async () => {
  const bySlug = await loadCourseContextBySlug(DEMO_COURSE_SLUG);

  if (bySlug !== null) {
    return bySlug;
  }

  const db = getDb();

  const demoRows = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.isDemo, true))
    .limit(1);

  const demoCourse = demoRows.at(0);

  if (demoCourse === undefined) {
    return null;
  }

  return await loadCourseContextById(demoCourse.id);
};

const resolveCourseFromSources = async (
  metadata: z.infer<typeof roomMetadataSchema> | null,
  dialedPhoneE164: string | null
) => {
  if (metadata?.courseId !== undefined && metadata.courseId.length > 0) {
    const found = await loadCourseContextById(metadata.courseId);

    if (found !== null) {
      return found;
    }
  }

  if (metadata?.courseSlug !== undefined && metadata.courseSlug.length > 0) {
    const found = await loadCourseContextBySlug(metadata.courseSlug);

    if (found !== null) {
      return found;
    }
  }

  if (dialedPhoneE164 !== null) {
    const found = await loadCourseByPinboundPhone(dialedPhoneE164);

    if (found !== null) {
      return found;
    }
  }

  return await loadDemoFallbackCourse();
};

export const resolveCallSession = async (
  rawMetadata: string | undefined,
  participant: RemoteParticipant
) => {
  const metadata = parseRoomMetadata(rawMetadata);
  const sipCallerRaw = participant.attributes["sip.phoneNumber"];
  const sipDialedRaw = participant.attributes["sip.trunkPhoneNumber"];

  const isSipParticipant =
    sipCallerRaw !== undefined ||
    sipDialedRaw !== undefined ||
    participant.identity.startsWith("sip_");

  const callerPhone = normalizePhoneToE164(sipCallerRaw);
  const dialedPhone = normalizePhoneToE164(sipDialedRaw);
  const courseContext = await resolveCourseFromSources(metadata, dialedPhone);

  if (courseContext === null) {
    throw new Error(
      "Could not resolve a golf course for this call (no matching courseId, pinboundPhone, or seeded demo course)."
    );
  }

  let channel: CallChannel = "web_demo";

  if (metadata?.channel !== undefined) {
    ({ channel } = metadata);
  } else if (isSipParticipant) {
    channel = "phone";
  }

  return {
    callerPhone,
    channel,
    courseContext,
    initialDemoOverrides: metadata?.demoOverrides ?? {},
  } satisfies ResolvedCallSession;
};

export const createActiveCallRecord = async (input: {
  courseId: string;
  livekitRoomName: string;
  channel: CallChannel;
  callerPhone: string | null;
}) => {
  const db = getDb();

  const inserted = await db
    .insert(calls)
    .values({
      callerPhone: input.callerPhone,
      channel: input.channel,
      courseId: input.courseId,
      livekitRoomName: input.livekitRoomName,
      status: "active",
    })
    .returning({ id: calls.id });

  const created = inserted.at(0);

  if (created === undefined) {
    throw new Error("Failed to insert active call record into Neon.");
  }

  return created.id;
};

export interface FinalizeCallInput {
  callId: string;
  courseContext: CourseContext;
  startedAtMs: number;
  transcript: TranscriptTurn[];
  actionsTaken: CallActions;
  latencyMetrics: LatencyMetrics;
  langsmithRunId: string | null;
}

export const finalizeCallAndAnalyze = async (input: FinalizeCallInput) => {
  const endedAt = new Date();

  const durationSeconds = Math.max(
    1,
    Math.round((endedAt.getTime() - input.startedAtMs) / 1000)
  );

  const db = getDb();

  await db
    .update(calls)
    .set({
      durationSeconds,
      endedAt,
      actionsTaken: input.actionsTaken,
      langsmithRunId: input.langsmithRunId,
      latencyMetrics: input.latencyMetrics,
      status: "completed",
      transcript: input.transcript,
    })
    .where(eq(calls.id, input.callId));

  const postCallGraph = await createPostCallGraph();

  try {
    await postCallGraph.invoke(
      {
        callId: input.callId,
        courseContext: input.courseContext,
        courseId: input.courseContext.id,
        langsmithRunId: input.langsmithRunId,
        logLangSmithFeedback: true,
        persistToDb: true,
        transcript: input.transcript,
      },
      {
        metadata: {
          callId: input.callId,
          courseId: input.courseContext.id,
          source: "livekit-post-call",
        },
        tags: ["pinbound-post-call"],
      }
    );
  } finally {
    await awaitAllCallbacks();
  }
};
