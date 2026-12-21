import { argv, env } from "node:process";

import {
  AutoSubscribe,
  ServerOptions,
  cli,
  defineAgent,
  inference,
  voice,
} from "@livekit/agents";
import type { JobContext, JobProcess } from "@livekit/agents";
import { createRuntimeCheckpointer } from "@pinbound/agent/checkpointer";
import { createLiveCallGraph } from "@pinbound/agent/live-call-graph";
import { createActiveCall } from "@pinbound/db/queries/calls";
import type { CallActions, TranscriptTurn } from "@pinbound/shared/types";

import {
  finalizeCallAndAnalyze,
  resolveCallSession,
} from "./call-lifecycle.ts";
import { attachDemoDataChannel, publishPinboundEvent } from "./data-channel.ts";
import { LangGraphLLM } from "./langgraph-llm.ts";
import type { CompiledLiveCallGraph, TurnEffects } from "./langgraph-llm.ts";
import { createLatencyCollector } from "./metrics.ts";
import { executeLiveKitSipTransfer } from "./sip-transfer.ts";

const DEFAULT_AGENT_NAME = "pinbound-receptionist";
const WEB_DEMO_MAX_DURATION_MS = 180_000;
const ENDPOINTING_MIN_DELAY_MS = 650;

interface WorkerProcessState {
  liveGraph: CompiledLiveCallGraph;
  closeCheckpointer: () => Promise<void>;
}

let cachedWorkerState: WorkerProcessState | undefined;

const getOrInitWorkerState = async () => {
  if (cachedWorkerState !== undefined) {
    return cachedWorkerState;
  }

  const { checkpointer, close } = createRuntimeCheckpointer();

  const liveGraph = await createLiveCallGraph({
    checkpointer,
    persistCallbacks: true,
    refreshDailyStatusFromDb: true,
  });

  cachedWorkerState = {
    closeCheckpointer: close,
    liveGraph,
  };

  return cachedWorkerState;
};

const createTtsProvider = () => {
  const voiceId = env.CARTESIA_VOICE_ID;

  if (voiceId !== undefined && voiceId.trim().length > 0) {
    return new inference.TTS({
      model: "cartesia/sonic-3",
      voice: voiceId.trim(),
    });
  }

  return new inference.TTS({
    model: "cartesia/sonic-3",
  });
};

export default defineAgent({
  prewarm: async (_proc: JobProcess) => {
    await getOrInitWorkerState();
  },

  entry: async (ctx: JobContext) => {
    const startedAtMs = Date.now();
    const { liveGraph } = await getOrInitWorkerState();

    await ctx.connect(undefined, AutoSubscribe.AUDIO_ONLY);
    const participant = await ctx.waitForParticipant();

    const rawMetadata =
      ctx.job.metadata.length > 0 ? ctx.job.metadata : ctx.room.metadata;

    const resolved = await resolveCallSession(rawMetadata, participant);
    const roomName = ctx.room.name ?? `pinbound-room-${startedAtMs}`;

    const callRecordRoomKey =
      ctx.job.id.length > 0
        ? `${roomName}#${ctx.job.id}`
        : `${roomName}#${startedAtMs}`;

    const callId = await createActiveCall({
      callerPhone: resolved.callerPhone,
      channel: resolved.channel,
      courseId: resolved.courseContext.id,
      livekitRoomName: callRecordRoomKey,
    });

    await publishPinboundEvent(ctx.room, {
      callId,
      courseName: resolved.courseContext.name,
      type: "call_started",
    });

    const demoChannel = attachDemoDataChannel(
      ctx.room,
      resolved.initialDemoOverrides
    );

    const latencyCollector = createLatencyCollector();
    const transcript: TranscriptTurn[] = [];
    let latestLangsmithRunId: string | null = null;

    let latestActionsTaken: CallActions = {
      smsSent: false,
      smsSimulated: false,
      transferAttempted: false,
      transferSucceeded: false,
    };

    let lastPublishedSmsTimestamp: string | null = null;
    let transferInFlight = false;
    let activeSpeechHandle: voice.SpeechHandle | null = null;

    const runSipTransfer = async (destination: string) => {
      const transferResult = await executeLiveKitSipTransfer({
        destinationE164: destination,
        participantIdentity: participant.identity,
        roomName,
      });

      latestActionsTaken = {
        ...latestActionsTaken,
        transferSucceeded: transferResult.ok,
      };
      await publishPinboundEvent(ctx.room, {
        destination,
        status: transferResult.ok ? "succeeded" : "failed",
        type: "transfer_status",
      });
    };

    const handleTurnEffects = async (effects: TurnEffects) => {
      latestActionsTaken = effects.actionsTaken;
      latestLangsmithRunId = effects.langsmithRunId;

      if (
        effects.lastSmsPreview !== null &&
        effects.lastSmsPreview.sentAt !== lastPublishedSmsTimestamp
      ) {
        lastPublishedSmsTimestamp = effects.lastSmsPreview.sentAt;
        await publishPinboundEvent(ctx.room, {
          preview: effects.lastSmsPreview,
          type: "sms_preview",
        });
      }

      if (
        effects.transferRequested &&
        effects.transferDestination !== null &&
        !transferInFlight
      ) {
        transferInFlight = true;
        const destination = effects.transferDestination;
        await publishPinboundEvent(ctx.room, {
          destination,
          status: "initiated",
          type: "transfer_status",
        });

        if (activeSpeechHandle === null) {
          void runSipTransfer(destination);
        } else {
          activeSpeechHandle.addDoneCallback(() => {
            void runSipTransfer(destination);
          });
        }
      }
    };

    const langgraphLlm = new LangGraphLLM({
      callId,
      callerPhone: resolved.callerPhone,
      channel: resolved.channel,
      courseId: resolved.courseContext.id,
      getDemoOverrides: demoChannel.getOverrides,
      graph: liveGraph,
      onTurnEffects: handleTurnEffects,
    });

    const session = new voice.AgentSession({
      llm: langgraphLlm,
      stt: new inference.STT({
        language: "en",
        model: "deepgram/nova-3",
      }),
      tts: createTtsProvider(),
      turnHandling: {
        endpointing: {
          minDelay: ENDPOINTING_MIN_DELAY_MS,
        },
        preemptiveGeneration: {
          enabled: false,
        },
      },
      vad: new inference.VAD({ model: "silero" }),
    });

    session.on(voice.AgentSessionEventTypes.SpeechCreated, (event) => {
      activeSpeechHandle = event.speechHandle;
    });

    session.on(voice.AgentSessionEventTypes.MetricsCollected, (event) => {
      latencyCollector.record(event.metrics);
    });

    session.on(voice.AgentSessionEventTypes.ConversationItemAdded, (event) => {
      if (event.item.type !== "message") {
        return;
      }

      const text = event.item.textContent?.trim();

      if (text === undefined || text.length === 0) {
        return;
      }

      if (event.item.role === "user") {
        transcript.push({
          text,
          role: "caller",
          timestamp: new Date(event.createdAt).toISOString(),
        });
      } else if (event.item.role === "assistant") {
        transcript.push({
          text,
          role: "agent",
          timestamp: new Date(event.createdAt).toISOString(),
        });
      }
    });

    const agent = new voice.Agent({
      instructions: `Pinbound voice receptionist for ${resolved.courseContext.name}`,
    });

    let demoCapTimer: ReturnType<typeof setTimeout> | undefined;

    if (resolved.channel === "web_demo") {
      demoCapTimer = setTimeout(() => {
        const wrapUpHandle = session.say(
          "Our three-minute live demo session has wrapped up. Thanks for testing Pinbound — your call summary will appear on screen in just a moment!",
          { allowInterruptions: false }
        );

        wrapUpHandle.addDoneCallback(() => {
          ctx.shutdown("demo_time_limit_reached");
        });
      }, WEB_DEMO_MAX_DURATION_MS);
    }

    ctx.addShutdownCallback(async () => {
      if (demoCapTimer !== undefined) {
        clearTimeout(demoCapTimer);
      }

      demoChannel.detach();

      await finalizeCallAndAnalyze({
        callId,
        startedAtMs,
        transcript,
        actionsTaken: latestActionsTaken,
        courseContext: resolved.courseContext,
        langsmithRunId: latestLangsmithRunId,
        latencyMetrics: latencyCollector.snapshot(),
      });
    });

    await session.start({
      agent,
      room: ctx.room,
    });

    session.say(resolved.courseContext.greeting, {
      allowInterruptions: true,
    });
  },
});

const currentFilePath = import.meta.filename;

if (argv.at(1) === currentFilePath) {
  cli.runApp(
    new ServerOptions({
      agent: currentFilePath,
      agentName: env.LIVEKIT_AGENT_NAME ?? DEFAULT_AGENT_NAME,
    })
  );
}
