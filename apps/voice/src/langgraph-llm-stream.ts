import { randomUUID } from "node:crypto";

import { AIMessageChunk, HumanMessage } from "@langchain/core/messages";
import { llm } from "@livekit/agents";
import type { APIConnectOptions } from "@livekit/agents";
import type { createLiveCallGraph } from "@pinbound/agent/live-call-graph";
import type { LiveCallState } from "@pinbound/agent/state";
import type {
  CallActions,
  CallChannel,
  DemoOverrides,
  SmsPreview,
} from "@pinbound/shared/types";
import { z } from "zod";

export type CompiledLiveCallGraph = Awaited<
  ReturnType<typeof createLiveCallGraph>
>;

export interface TurnEffects {
  actionsTaken: CallActions;
  lastSmsPreview: SmsPreview | null;
  transferRequested: boolean;
  transferDestination: string | null;
  langsmithRunId: string;
}

export interface LangGraphLlmOptions {
  graph: CompiledLiveCallGraph;
  courseId: string;
  callId: string;
  channel: CallChannel;
  callerPhone: string | null;
  model?: string;
  getDemoOverrides: () => DemoOverrides;
  onTurnEffects?: (effects: TurnEffects) => Promise<void> | void;
}

const VOICE_RESPONDER_NODE = "voiceResponder";

const chunkContentSchema = z.union([
  z.string(),
  z.array(
    z.object({
      type: z.string().optional(),
      text: z.string().optional(),
    })
  ),
]);

const streamMetadataSchema = z.object({
  langgraph_node: z.string().optional(),
  langgraph_step: z.number().optional(),
});

const extractSpokenTextDelta = (chunk: AIMessageChunk) => {
  const parsed = chunkContentSchema.safeParse(chunk.content);

  if (!parsed.success) {
    return "";
  }

  if (Array.isArray(parsed.data)) {
    const parts: string[] = [];

    for (const block of parsed.data) {
      if (block.type === "text" && block.text !== undefined) {
        parts.push(block.text);
      }
    }

    return parts.join("");
  }

  return parsed.data;
};

const extractLatestUserText = (chatCtx: llm.ChatContext) => {
  for (let index = chatCtx.items.length - 1; index >= 0; index -= 1) {
    const item = chatCtx.items.at(index);

    if (item !== undefined && item.type === "message" && item.role === "user") {
      const text = item.textContent?.trim();

      if (text !== undefined && text.length > 0) {
        return text;
      }
    }
  }

  return null;
};

interface StepSpacerState {
  lastStep: number | null;
  endedWithSpace: boolean;
}

const formatChunkForStep = (
  textDelta: string,
  currentStep: number | undefined,
  spacer: StepSpacerState
) => {
  const crossedStep =
    spacer.lastStep !== null &&
    currentStep !== undefined &&
    currentStep !== spacer.lastStep;

  const needsSeparator =
    crossedStep && !spacer.endedWithSpace && !textDelta.startsWith(" ");

  const content = needsSeparator ? ` ${textDelta}` : textDelta;

  if (currentStep !== undefined) {
    spacer.lastStep = currentStep;
  }

  spacer.endedWithSpace = content.endsWith(" ");

  return content;
};

export class LangGraphLLMStream extends llm.LLMStream {
  private readonly sessionOptions: LangGraphLlmOptions;

  constructor(
    llmInstance: llm.LLM,
    sessionOptions: LangGraphLlmOptions,
    params: {
      chatCtx: llm.ChatContext;
      toolCtx?: llm.ToolContextLike;
      connOptions: APIConnectOptions;
    }
  ) {
    super(llmInstance, params);
    this.sessionOptions = sessionOptions;
  }

  protected override async run() {
    const userText = extractLatestUserText(this.chatCtx);

    if (userText === null) {
      return;
    }

    const requestId = randomUUID();

    const {
      callId,
      callerPhone,
      channel,
      courseId,
      getDemoOverrides,
      graph,
      onTurnEffects,
    } = this.sessionOptions;

    let latestState: LiveCallState | null = null;

    const spacer: StepSpacerState = {
      endedWithSpace: true,
      lastStep: null,
    };

    try {
      const stream = await graph.stream(
        {
          callId,
          callerPhone,
          channel,
          courseId,
          demoOverrides: getDemoOverrides(),
          messages: [new HumanMessage(userText)],
        },
        {
          configurable: { thread_id: callId },
          metadata: {
            callId,
            channel,
            courseId,
            source: "livekit-voice",
          },
          runId: requestId,
          signal: this.abortController.signal,
          streamMode: ["messages", "values"],
          tags: ["pinbound-live", channel],
        }
      );

      for await (const [mode, payload] of stream) {
        if (this.abortController.signal.aborted) {
          return;
        }

        if (mode === "messages") {
          const [chunk, rawMetadata] = payload;
          const parsedMeta = streamMetadataSchema.safeParse(rawMetadata);

          if (
            parsedMeta.success &&
            parsedMeta.data.langgraph_node === VOICE_RESPONDER_NODE &&
            AIMessageChunk.isInstance(chunk)
          ) {
            const textDelta = extractSpokenTextDelta(chunk);

            if (textDelta.length > 0) {
              const content = formatChunkForStep(
                textDelta,
                parsedMeta.data.langgraph_step,
                spacer
              );

              this.queue.put({
                id: requestId,
                delta: {
                  content,
                  role: "assistant",
                },
              });
            }
          }
        } else if (mode === "values") {
          latestState = payload;
        }
      }
    } catch (error) {
      if (this.abortController.signal.aborted) {
        return;
      }

      throw error;
    }

    if (
      !this.abortController.signal.aborted &&
      latestState !== null &&
      onTurnEffects !== undefined
    ) {
      await onTurnEffects({
        actionsTaken: latestState.actionsTaken,
        langsmithRunId: requestId,
        lastSmsPreview: latestState.lastSmsPreview,
        transferDestination: latestState.transferDestination,
        transferRequested: latestState.transferRequested,
      });
    }
  }
}
