import {
  AIMessage,
  SystemMessage,
  ToolMessage,
} from "@langchain/core/messages";
import type { BaseCheckpointSaver } from "@langchain/langgraph";
import { END, START, StateGraph } from "@langchain/langgraph";
import { getDb } from "@pinbound/db/client";
import { callbackTickets } from "@pinbound/db/schema";
import type { CallActions } from "@pinbound/db/types";

import { fetchFreshDailyStatus, loadCourseContextById } from "./course-loader";
import {
  applyDemoOverrides,
  evaluateToolCallPolicy,
  isShopOpenNow,
} from "./guardrails";
import { createChatModel } from "./model";
import { buildVoiceSystemPrompt } from "./prompts";
import { LiveCallStateAnnotation } from "./state";
import type {
  CourseContext,
  GuardDecision,
  LiveCallState,
  LiveCallUpdate,
  SmsPreview,
} from "./state";
import { LIVE_CALL_TOOLS } from "./tools";
import { sendTwilioSms } from "./twilio-sms";

export interface CreateLiveCallGraphOptions {
  model?: string;
  checkpointer?: BaseCheckpointSaver;
  refreshDailyStatusFromDb?: boolean;
  persistCallbacks?: boolean;
}

interface DecisionOutcome {
  toolMessage: ToolMessage;
  smsCountDelta: number;
  actionsPatch: Partial<CallActions>;
  lastSmsPreview: SmsPreview | null;
  transferRequested: boolean;
  transferDestination: string | null;
}

type SmsGuardDecision = Extract<
  GuardDecision,
  { toolName: "send_booking_link_sms"; status: "approved" | "simulated" }
>;

type CallbackGuardDecision = Extract<
  GuardDecision,
  { toolName: "take_callback_message"; status: "approved" }
>;

const executeSmsDecision = async (
  decision: SmsGuardDecision,
  state: LiveCallState
) => {
  const { bookingUrl, courseName, phoneNumber: to } = decision;
  const body = `${courseName}: Book your tee time online anytime here: ${bookingUrl}`;
  const sentAt = new Date().toISOString();

  if (decision.status === "simulated") {
    const preview: SmsPreview = {
      body,
      bookingUrl,
      sentAt,
      to,
      simulated: true,
    };

    return {
      toolMessage: new ToolMessage({
        tool_call_id: decision.toolCallId,
        name: decision.toolName,
        content: JSON.stringify({
          to,
          status: "simulated",
          message:
            "Booking link SMS preview sent in browser demo mode. Let the caller know it has been sent and do not read the URL aloud.",
        }),
      }),
      smsCountDelta: 1,
      actionsPatch: {
        smsSent: false,
        smsSimulated: true,
        smsRecipient: to,
      },
      lastSmsPreview: preview,
      transferRequested: false,
      transferDestination: null,
    } satisfies DecisionOutcome;
  }

  const twilioResult = await sendTwilioSms({
    body,
    to,
    from: state.courseContext?.pinboundPhone ?? undefined,
  });

  if (!twilioResult.ok) {
    return {
      toolMessage: new ToolMessage({
        tool_call_id: decision.toolCallId,
        name: decision.toolName,
        content: JSON.stringify({
          status: "error",
          reason:
            twilioResult.error ??
            "Could not deliver SMS right now. Apologize briefly and offer a callback instead.",
        }),
      }),
      smsCountDelta: 0,
      actionsPatch: {},
      lastSmsPreview: null,
      transferRequested: false,
      transferDestination: null,
    } satisfies DecisionOutcome;
  }

  const preview: SmsPreview = {
    body,
    bookingUrl,
    sentAt,
    to,
    simulated: false,
  };

  return {
    toolMessage: new ToolMessage({
      tool_call_id: decision.toolCallId,
      name: decision.toolName,
      content: JSON.stringify({
        to,
        status: "sent",
        sid: twilioResult.sid,
        message:
          "Booking link SMS delivered. Confirm briefly to the caller without reading the URL aloud.",
      }),
    }),
    smsCountDelta: 1,
    actionsPatch: {
      smsSent: true,
      smsSimulated: false,
      smsRecipient: to,
    },
    lastSmsPreview: preview,
    transferRequested: false,
    transferDestination: null,
  } satisfies DecisionOutcome;
};

const executeCallbackDecision = async (
  decision: CallbackGuardDecision,
  state: LiveCallState,
  persistCallbacks: boolean
) => {
  const { callerName, callerPhone, category, notes } = decision;

  let ticketId = "eval-callback-ticket";

  if (persistCallbacks && state.courseId.length > 0) {
    const db = getDb();

    const inserted = await db
      .insert(callbackTickets)
      .values({
        callerName,
        callerPhone,
        category,
        notes,
        courseId: state.courseId,
        callId: state.callId,
        status: "open",
      })
      .returning({ id: callbackTickets.id });

    const created = inserted.at(0);

    if (created !== undefined) {
      ticketId = created.id;
    }
  }

  return {
    toolMessage: new ToolMessage({
      tool_call_id: decision.toolCallId,
      name: decision.toolName,
      content: JSON.stringify({
        callerName,
        callerPhone,
        category,
        ticketId,
        status: "saved",
        message:
          "Callback message logged for the pro shop team. Confirm warmly to the caller that staff will reach back out.",
      }),
    }),
    smsCountDelta: 0,
    actionsPatch: {
      callbackTicketId: ticketId,
    },
    lastSmsPreview: null,
    transferRequested: false,
    transferDestination: null,
  } satisfies DecisionOutcome;
};

const executeSingleDecision = async (
  decision: GuardDecision,
  state: LiveCallState,
  persistCallbacks: boolean
) => {
  if (decision.status === "blocked") {
    return {
      toolMessage: new ToolMessage({
        tool_call_id: decision.toolCallId,
        name: decision.toolName,
        content: JSON.stringify({
          status: "blocked",
          reason: decision.reason,
        }),
      }),
      smsCountDelta: 0,
      actionsPatch: {},
      lastSmsPreview: null,
      transferRequested: false,
      transferDestination: null,
    } satisfies DecisionOutcome;
  }

  if (decision.toolName === "send_booking_link_sms") {
    return await executeSmsDecision(decision, state);
  }

  if (decision.toolName === "transfer_to_pro_shop") {
    return {
      toolMessage: new ToolMessage({
        tool_call_id: decision.toolCallId,
        name: decision.toolName,
        content: JSON.stringify({
          status: "transfer_initiated",
          transferPhone: decision.transferPhone,
          message:
            "Live transfer to pro shop is ready. Say a brief handoff line letting the caller know you are connecting them now.",
        }),
      }),
      smsCountDelta: 0,
      actionsPatch: {
        transferAttempted: true,
      },
      lastSmsPreview: null,
      transferRequested: true,
      transferDestination: decision.transferPhone,
    } satisfies DecisionOutcome;
  }

  return await executeCallbackDecision(decision, state, persistCallbacks);
};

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
  const baseModel = await createChatModel({
    model: options.model,
    maxTokens: 350,
  });

  const modelWithTools = baseModel.bindTools(LIVE_CALL_TOOLS);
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
        shopOpen: false,
        shopHoursSummary: "Course profile not loaded.",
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
      shopOpen: openCheck.isOpen,
      shopHoursSummary: openCheck.reason,
    } satisfies LiveCallUpdate;
  };

  const voiceResponder = async (state: LiveCallState) => {
    const effectiveStatus =
      state.courseContext === null
        ? {
            isOpen: false,
            frostDelay: false,
            cartPathOnly: false,
            aerification: false,
            updatedAt: new Date().toISOString(),
          }
        : applyDemoOverrides(
            state.courseContext.dailyStatus,
            state.demoOverrides
          );

    const systemPrompt = buildVoiceSystemPrompt(state, effectiveStatus);

    const response = await modelWithTools.invoke([
      new SystemMessage(systemPrompt),
      ...state.messages,
    ]);

    return {
      messages: [response],
    } satisfies LiveCallUpdate;
  };

  const executeTool = async (state: LiveCallState) => {
    const outcomes = await Promise.all(
      state.pendingGuardDecisions.map(
        async (decision) =>
          await executeSingleDecision(decision, state, persistCallbacks)
      )
    );

    const toolMessages: ToolMessage[] = [];

    let { smsCount, transferRequested, transferDestination, lastSmsPreview } =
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
      messages: toolMessages,
      pendingGuardDecisions: [],
      actionsTaken: {
        ...state.actionsTaken,
        ...actionsPatch,
      },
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
