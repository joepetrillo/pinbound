import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";
import type { RemoteParticipant } from "@livekit/rtc-node";
import { normalizePhoneToE164 } from "@pinbound/agent/hours-and-phone";
import { createPostCallGraph } from "@pinbound/agent/post-call-graph";
import { saveCompletedCall } from "@pinbound/db/queries/calls";
import {
  loadAnyDemoCourseContext,
  loadCourseContextById,
  loadCourseContextByPinboundPhone,
  loadCourseContextBySlug,
} from "@pinbound/db/queries/courses";
import type {
  CallActions,
  CallChannel,
  CourseContext,
  DemoOverrides,
  LatencyMetrics,
  TranscriptTurn,
} from "@pinbound/shared/types";
import { CALL_CHANNELS, demoOverridesSchema } from "@pinbound/shared/types";
import { z } from "zod";

const DEMO_COURSE_SLUG = "pinecrest-golf-club";

const roomMetadataSchema = z.object({
  courseId: z.string().optional(),
  courseSlug: z.string().optional(),
  channel: z.enum(CALL_CHANNELS).optional(),
  demoOverrides: demoOverridesSchema.optional(),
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

const loadDemoFallbackCourse = async () =>
  (await loadCourseContextBySlug(DEMO_COURSE_SLUG)) ??
  (await loadAnyDemoCourseContext());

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
    const found = await loadCourseContextByPinboundPhone(dialedPhoneE164);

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

  await saveCompletedCall(input.callId, {
    durationSeconds,
    endedAt,
    actionsTaken: input.actionsTaken,
    langsmithRunId: input.langsmithRunId,
    latencyMetrics: input.latencyMetrics,
    transcript: input.transcript,
  });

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
