import { ToolMessage } from "@langchain/core/messages";
import {
  addToCallbackTicket,
  createCallbackTicket,
} from "@pinbound/db/queries/callback-tickets";
import type { CallActions, SmsPreview } from "@pinbound/shared/types";

import type { GuardDecision, LiveCallState } from "../graphs/state.ts";
import { sendTwilioSms } from "./twilio-sms.ts";

export interface DecisionOutcome {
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
      actionsPatch: {
        smsRecipient: to,
        smsSent: false,
        smsSimulated: true,
      },
      lastSmsPreview: preview,
      smsCountDelta: 1,
      toolMessage: new ToolMessage({
        content: JSON.stringify({
          to,
          message:
            "Booking link SMS preview sent in browser demo mode. Let the caller know it has been sent and do not read the URL aloud.",
          status: "simulated",
        }),
        name: decision.toolName,
        tool_call_id: decision.toolCallId,
      }),
      transferDestination: null,
      transferRequested: false,
    } satisfies DecisionOutcome;
  }

  const twilioResult = await sendTwilioSms({
    body,
    to,
    from: state.courseContext?.pinboundPhone ?? undefined,
  });

  if (!twilioResult.ok) {
    return {
      actionsPatch: {},
      lastSmsPreview: null,
      smsCountDelta: 0,
      toolMessage: new ToolMessage({
        content: JSON.stringify({
          reason:
            twilioResult.error ??
            "Could not deliver SMS right now. Apologize briefly and offer a callback instead.",
          status: "error",
        }),
        name: decision.toolName,
        tool_call_id: decision.toolCallId,
      }),
      transferDestination: null,
      transferRequested: false,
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
    actionsPatch: {
      smsRecipient: to,
      smsSent: true,
      smsSimulated: false,
    },
    lastSmsPreview: preview,
    smsCountDelta: 1,
    toolMessage: new ToolMessage({
      content: JSON.stringify({
        to,
        message:
          "Booking link SMS delivered. Confirm briefly to the caller without reading the URL aloud.",
        sid: twilioResult.sid,
        status: "sent",
      }),
      name: decision.toolName,
      tool_call_id: decision.toolCallId,
    }),
    transferDestination: null,
    transferRequested: false,
  } satisfies DecisionOutcome;
};

const executeCallbackDecision = async (
  decision: CallbackGuardDecision,
  state: LiveCallState,
  persistCallbacks: boolean
) => {
  const { callerName, callerPhone, category, notes } = decision;
  const existingTicketId = state.actionsTaken.callbackTicketId;

  let ticketId = existingTicketId ?? "eval-callback-ticket";
  let updatedExisting = false;

  if (persistCallbacks && state.courseId.length > 0) {
    if (
      existingTicketId !== undefined &&
      existingTicketId.length > 0 &&
      existingTicketId !== "eval-callback-ticket"
    ) {
      await addToCallbackTicket(existingTicketId, {
        callerName,
        callerPhone,
        category,
        notes,
      });
      ticketId = existingTicketId;
      updatedExisting = true;
    } else {
      const createdId = await createCallbackTicket({
        callerName,
        callerPhone,
        category,
        notes,
        callId: state.callId,
        courseId: state.courseId,
      });

      ticketId = createdId ?? ticketId;
    }
  }

  return {
    actionsPatch: {
      callbackTicketId: ticketId,
    },
    lastSmsPreview: null,
    smsCountDelta: 0,
    toolMessage: new ToolMessage({
      content: JSON.stringify({
        callerName,
        callerPhone,
        category,
        ticketId,
        message: updatedExisting
          ? "Added the new details to the caller's existing callback ticket for the pro shop team. Confirm briefly that their message has been updated."
          : "Callback message logged for the pro shop team. Confirm warmly to the caller that staff will reach back out.",
        status: updatedExisting ? "updated" : "saved",
      }),
      name: decision.toolName,
      tool_call_id: decision.toolCallId,
    }),
    transferDestination: null,
    transferRequested: false,
  } satisfies DecisionOutcome;
};

export const executeGuardDecision = async (
  decision: GuardDecision,
  state: LiveCallState,
  persistCallbacks: boolean
) => {
  if (decision.status === "blocked") {
    return {
      actionsPatch: {},
      lastSmsPreview: null,
      smsCountDelta: 0,
      toolMessage: new ToolMessage({
        content: JSON.stringify({
          reason: decision.reason,
          status: "blocked",
        }),
        name: decision.toolName,
        tool_call_id: decision.toolCallId,
      }),
      transferDestination: null,
      transferRequested: false,
    } satisfies DecisionOutcome;
  }

  if (decision.toolName === "send_booking_link_sms") {
    return await executeSmsDecision(decision, state);
  }

  if (decision.toolName === "transfer_to_pro_shop") {
    return {
      actionsPatch: {
        transferAttempted: true,
      },
      lastSmsPreview: null,
      smsCountDelta: 0,
      toolMessage: new ToolMessage({
        content: JSON.stringify({
          message:
            "Live transfer to pro shop is ready. Say a brief handoff line letting the caller know you are connecting them now.",
          status: "transfer_initiated",
          transferPhone: decision.transferPhone,
        }),
        name: decision.toolName,
        tool_call_id: decision.toolCallId,
      }),
      transferDestination: decision.transferPhone,
      transferRequested: true,
    } satisfies DecisionOutcome;
  }

  return await executeCallbackDecision(decision, state, persistCallbacks);
};
