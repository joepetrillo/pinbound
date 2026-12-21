import { AIMessage, SystemMessage } from "@langchain/core/messages";
import type { ToolMessage } from "@langchain/core/messages";
import { END, START, StateGraph } from "@langchain/langgraph";
import type { BaseCheckpointSaver } from "@langchain/langgraph";
import type { CallActions } from "@pinbound/db/types";

import {
  fetchFreshDailyStatus,
  loadCourseContextById,
} from "../domain/course-loader.ts";
import {
  applyDemoOverrides,
  isShopOpenNow,
} from "../domain/hours-and-phone.ts";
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
import type {
  CourseContext,
  GuardDecision,
  LiveCallState,
  LiveCallUpdate,
} from "./state.ts";

export interface CreateLiveCallGraphOptions {
  model?: string;
  checkpointer?: BaseCheckpointSaver;
  refreshDailyStatusFromDb?: boolean;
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

  const refreshDailyStatusFromDb = options.refreshDailyStatusFromDb ?? true;
  const persistCallbacks = options.persistCallbacks ?? true;

  const hydrateContext = async (state: LiveCallState) => {
    let courseContext: CourseContext | null = state.courseContext;

    if (courseContext === null && state.courseId.length > 0) {
      courseContext = await loadCourseContextById(state.courseId);
    } else if (
      courseContext !== null &&
      refreshDailyStatusFromDb &&
      state.courseId.length > 0
    ) {
      const freshStatus = await fetchFreshDailyStatus(state.courseId);

      if (freshStatus !== null) {
        courseContext = {
          ...courseContext,
          dailyStatus: freshStatus,
        };
      }
    }

    if (courseContext === null) {
      return {
        shopHoursSummary: "Course profile not loaded.",
        shopOpen: false,
      } satisfies LiveCallUpdate;
    }

    const effectiveStatus = applyDemoOverrides(
      courseContext.dailyStatus,
      state.demoOverrides
    );

    const now = state.nowIso === null ? new Date() : new Date(state.nowIso);

    const openCheck = isShopOpenNow(
      courseContext.hours,
      courseContext.timezone,
      effectiveStatus,
      state.demoOverrides,
      now
    );

    return {
      courseContext,
      courseId: courseContext.id,
      shopHoursSummary: openCheck.reason,
      shopOpen: openCheck.isOpen,
    } satisfies LiveCallUpdate;
  };

  const voiceResponder = async (state: LiveCallState) => {
    const effectiveStatus =
      state.courseContext === null
        ? {
            aerification: false,
            cartPathOnly: false,
            frostDelay: false,
            isOpen: false,
            updatedAt: new Date().toISOString(),
          }
        : applyDemoOverrides(
            state.courseContext.dailyStatus,
            state.demoOverrides
          );

    const systemPrompt = buildVoiceSystemPrompt(state, effectiveStatus);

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
