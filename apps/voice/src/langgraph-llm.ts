import { DEFAULT_API_CONNECT_OPTIONS, llm } from "@livekit/agents";
import type { APIConnectOptions } from "@livekit/agents";
import { resolveModelId } from "@pinbound/agent/model";

import { LangGraphLLMStream } from "./langgraph-llm-stream.ts";
import type { LangGraphLlmOptions } from "./langgraph-llm-stream.ts";

export type {
  CompiledLiveCallGraph,
  LangGraphLlmOptions,
  TurnEffects,
} from "./langgraph-llm-stream.ts";

export class LangGraphLLM extends llm.LLM {
  private readonly sessionOptions: LangGraphLlmOptions;
  private readonly resolvedModel: string;
  private readonly providerName = "langgraph";

  constructor(options: LangGraphLlmOptions) {
    super();
    this.sessionOptions = options;
    this.resolvedModel = resolveModelId(options.model);
  }

  override label() {
    return `pinbound.langgraph.${this.resolvedModel}`;
  }

  override get model() {
    return this.resolvedModel;
  }

  override get provider() {
    return this.providerName;
  }

  override chat({
    chatCtx,
    toolCtx,
    connOptions = DEFAULT_API_CONNECT_OPTIONS,
  }: {
    chatCtx: llm.ChatContext;
    toolCtx?: llm.ToolContextLike;
    connOptions?: APIConnectOptions;
  }) {
    return new LangGraphLLMStream(this, this.sessionOptions, {
      chatCtx,
      connOptions,
      toolCtx,
    });
  }
}
