import { env } from "node:process";

import { initChatModel } from "langchain/chat_models/universal";

export const DEFAULT_LLM_MODEL = "anthropic:claude-haiku-5-5";

export interface CreateChatModelOptions {
  model?: string;
  maxTokens?: number;
}

export const isAnthropicModel = (modelId: string) =>
  modelId.startsWith("anthropic:") || modelId.startsWith("claude-");

export const resolveModelId = (override?: string) => {
  if (override !== undefined && override.trim().length > 0) {
    return override.trim();
  }

  const fromEnv = env.PINBOUND_LLM_MODEL;

  if (fromEnv !== undefined && fromEnv.trim().length > 0) {
    return fromEnv.trim();
  }

  return DEFAULT_LLM_MODEL;
};

export const createChatModel = async (options: CreateChatModelOptions = {}) => {
  const modelId = resolveModelId(options.model);
  const maxTokens = options.maxTokens ?? 400;

  if (isAnthropicModel(modelId)) {
    return await initChatModel(modelId, {
      maxTokens,
      thinking: { type: "disabled" },
    });
  }

  return await initChatModel(modelId, {
    maxTokens,
  });
};
