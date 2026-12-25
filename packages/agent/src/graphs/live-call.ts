import { AIMessage, SystemMessage } from "@langchain/core/messages";
import type { ToolMessage } from "@langchain/core/messages";
import { END, START, StateGraph } from "@langchain/langgraph";
import type { BaseCheckpointSaver } from "@langchain/langgraph";
import {
  fetchClubCourses,
  loadClubContextById,
} from "@pinbound/db/queries/clubs";
import type { CallActions, ClubContext } from "@pinbound/shared/types";

import { isShopOpenNow } from "../domain/hours-and-phone.ts";
import { evaluateToolCallPolicy } from "../domain/policy-guard.ts";
import { buildVoiceSystemPrompt } from "../domain/prompts.ts";
import {
  createChatModel,
  isAnthropicModel,
  resolveModelId,
} from "../infra/model.ts";
import { LIVE_CALL_TOOLS } from "../tools/definitions.ts";
import { executeGuardDecision } from "../tools/executors.ts";
import { closeInterruptedToolCalls } from "./message-history.ts";
import { LiveCallStateAnnotation } from "./state.ts";
import type { GuardDecision, LiveCallState, LiveCallUpdate } from "./state.ts";

export interface CreateLiveCallGraphOptions {
  model?: string;
  checkpointer?: BaseCheckpointSaver;
  refreshCoursesFromDb?: boolean;
  persistCallbacks?: boolean;
}

const routeAfterResponder = (state: LiveCallState) => {
  const lastMessage = state.messages.at(-1);

  if (
    lastMessage !== undefined &&
    AIMessage.isInstance(lastMessage) &&
    lastMessage.tool_calls !== undefined &&
    lastMessage.tool_calls.length > 0
  ) {
    return "policyGuard";
  }

  return END;
};

const policyGuard = (state: LiveCallState) => {
  const lastMessage = state.messages.at(-1);

  if (
    lastMessage === undefined ||
    !AIMessage.isInstance(lastMessage) ||
    lastMessage.tool_calls === undefined
  ) {
    return { pendingGuardDecisions: [] } satisfies LiveCallUpdate;
  }

  const decisions: GuardDecision[] = [];

  for (const toolCall of lastMessage.tool_calls) {
    decisions.push(evaluateToolCallPolicy(toolCall, state));
  }

  return { pendingGuardDecisions: decisions } satisfies LiveCallUpdate;
};

export const createLiveCallGraph = async (
  options: CreateLiveCallGraphOptions = {}
) => {
  const modelId = resolveModelId(options.model);

  const baseModel = await createChatModel({
    maxTokens: 350,
    model: modelId,
  });

  const modelWithTools = isAnthropicModel(modelId)
    ? baseModel.bindTools(LIVE_CALL_TOOLS, {
        cache_control: { type: "ephemeral" },
      })
    : baseModel.bindTools(LIVE_CALL_TOOLS);

  const refreshCoursesFromDb = options.refreshCoursesFromDb ?? true;
  const persistCallbacks = options.persistCallbacks ?? true;

  const hydrateContext = async (state: LiveCallState) => {
    let clubContext: ClubContext | null = state.clubContext;

    if (clubContext === null && state.clubId.length > 0) {
      clubContext = await loadClubContextById(state.clubId);
    } else if (
      clubContext !== null &&
      refreshCoursesFromDb &&
      state.clubId.length > 0
    ) {
      clubContext = {
        ...clubContext,
        courses: await fetchClubCourses(state.clubId),
      };
    }

    if (clubContext === null) {
      return {
        shopHoursSummary: "Club profile not loaded.",
        shopOpen: false,
      } satisfies LiveCallUpdate;
    }

    const now = state.nowIso === null ? new Date() : new Date(state.nowIso);

    const openCheck = isShopOpenNow(
      clubContext.hours,
      clubContext.timezone,
      clubContext.courses.some(({ dailyStatus }) => dailyStatus.isOpen),
      state.demoOverrides,
      now
    );

    return {
      clubContext,
      clubId: clubContext.id,
      shopHoursSummary: openCheck.reason,
      shopOpen: openCheck.isOpen,
    } satisfies LiveCallUpdate;
  };

  const voiceResponder = async (state: LiveCallState) => {
    const systemPrompt = buildVoiceSystemPrompt(state);

    const response = await modelWithTools.invoke([
      new SystemMessage(systemPrompt),
      ...closeInterruptedToolCalls(state.messages),
    ]);

    return {
      messages: [response],
    } satisfies LiveCallUpdate;
  };

  const executeTool = async (state: LiveCallState) => {
    const outcomes = await Promise.all(
      state.pendingGuardDecisions.map(
        async (decision) =>
          await executeGuardDecision(decision, state, persistCallbacks)
      )
    );

    const toolMessages: ToolMessage[] = [];

    let { lastSmsPreview, smsCount, transferDestination, transferRequested } =
      state;

    const actionsPatch: Partial<CallActions> = {};

    for (const outcome of outcomes) {
      toolMessages.push(outcome.toolMessage);
      smsCount += outcome.smsCountDelta;
      Object.assign(actionsPatch, outcome.actionsPatch);

      if (outcome.lastSmsPreview !== null) {
        ({ lastSmsPreview } = outcome);
      }

      if (outcome.transferRequested) {
        transferRequested = true;
      }

      if (outcome.transferDestination !== null) {
        ({ transferDestination } = outcome);
      }
    }

    return {
      lastSmsPreview,
      smsCount,
      transferDestination,
      transferRequested,
      actionsTaken: {
        ...state.actionsTaken,
        ...actionsPatch,
      },
      messages: toolMessages,
      pendingGuardDecisions: [],
    } satisfies LiveCallUpdate;
  };

  const graph = new StateGraph(LiveCallStateAnnotation)
    .addNode("hydrateContext", hydrateContext)
    .addNode("voiceResponder", voiceResponder)
    .addNode("policyGuard", policyGuard)
    .addNode("executeTool", executeTool)
    .addEdge(START, "hydrateContext")
    .addEdge("hydrateContext", "voiceResponder")
    .addConditionalEdges("voiceResponder", routeAfterResponder, {
      policyGuard: "policyGuard",
      [END]: END,
    })
    .addEdge("policyGuard", "executeTool")
    .addEdge("executeTool", "voiceResponder");

  return graph.compile({
    checkpointer: options.checkpointer,
  });
};
