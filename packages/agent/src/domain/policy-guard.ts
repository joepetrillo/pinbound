import { env } from "node:process";

import type { ToolCall } from "@langchain/core/messages/tool";

import type { GuardDecision, LiveCallState } from "../graphs/state.ts";
import {
  sendBookingLinkSmsSchema,
  takeCallbackMessageSchema,
  transferToProShopSchema,
} from "../tools/definitions.ts";
import { normalizePhoneToE164 } from "./hours-and-phone.ts";

const MAX_SMS_PER_CALL = 1;

const blockDecision = (toolCallId: string, toolName: string, reason: string) =>
  ({
    reason,
    toolCallId,
    toolName,
    status: "blocked",
  }) satisfies GuardDecision;

const evaluateSendBookingLinkPolicy = (
  toolCallId: string,
  rawArgs: ToolCall["args"],
  state: LiveCallState
) => {
  const course = state.courseContext;

  if (
    course === null ||
    course.bookingUrl === null ||
    course.bookingUrl.trim().length === 0
  ) {
    return blockDecision(
      toolCallId,
      "send_booking_link_sms",
      "No online booking URL is configured for this course. Offer to take a callback message instead."
    );
  }

  if (state.smsCount >= MAX_SMS_PER_CALL) {
    return blockDecision(
      toolCallId,
      "send_booking_link_sms",
      "Policy block: A booking link text was already sent during this call (maximum 1 SMS per call). Politely remind the caller to check their messages."
    );
  }

  const parsed = sendBookingLinkSmsSchema.safeParse(rawArgs);

  if (!parsed.success || !parsed.data.confirmedByCaller) {
    return blockDecision(
      toolCallId,
      "send_booking_link_sms",
      "Policy block: Caller has not explicitly confirmed they want a text message yet. Ask the caller for permission before sending the booking link."
    );
  }

  const argPhone = parsed.data.phoneNumber?.trim();

  const rawPhone =
    argPhone !== undefined && argPhone.length > 0
      ? argPhone
      : state.callerPhone;

  const normalizedPhone = normalizePhoneToE164(rawPhone);

  if (normalizedPhone === null) {
    return blockDecision(
      toolCallId,
      "send_booking_link_sms",
      "Policy block: Missing or invalid mobile phone number. Ask the caller for a valid 10-digit mobile number to text the booking link."
    );
  }

  const liveSmsEnabled = env.TWILIO_SMS_ENABLED === "true";
  const shouldSimulate = state.channel !== "phone" || !liveSmsEnabled;

  return {
    toolCallId,
    bookingUrl: course.bookingUrl,
    courseName: course.name,
    phoneNumber: normalizedPhone,
    reason: shouldSimulate
      ? "Simulated booking link SMS approved for browser demo or test mode."
      : "Live Twilio booking link SMS approved.",
    status: shouldSimulate ? "simulated" : "approved",
    toolName: "send_booking_link_sms",
  } satisfies GuardDecision;
};

const evaluateTransferPolicy = (
  toolCallId: string,
  rawArgs: ToolCall["args"],
  state: LiveCallState
) => {
  const course = state.courseContext;
  const parsed = transferToProShopSchema.safeParse(rawArgs);

  const callerReason =
    parsed.success && parsed.data.reason.trim().length > 0
      ? parsed.data.reason.trim()
      : "Caller requested to speak with the pro shop staff";

  if (state.channel !== "phone") {
    return blockDecision(
      toolCallId,
      "transfer_to_pro_shop",
      "Live phone transfer is only available on telephone calls, not in browser mode. Apologize briefly and offer to take a callback message for the pro shop staff."
    );
  }

  if (!state.shopOpen) {
    return blockDecision(
      toolCallId,
      "transfer_to_pro_shop",
      `Cannot transfer right now: ${state.shopHoursSummary} Offer to take a callback message so the pro shop can call back when they open.`
    );
  }

  const normalizedTransferPhone = normalizePhoneToE164(
    course?.transferPhone ?? null
  );

  if (normalizedTransferPhone === null) {
    return blockDecision(
      toolCallId,
      "transfer_to_pro_shop",
      "No direct pro shop transfer line is configured for this course. Offer to take a callback message so staff can return their call shortly."
    );
  }

  return {
    callerReason,
    toolCallId,
    reason:
      "Pro shop is open and transfer line is configured; transfer approved.",
    status: "approved",
    toolName: "transfer_to_pro_shop",
    transferPhone: normalizedTransferPhone,
  } satisfies GuardDecision;
};

const evaluateCallbackPolicy = (
  toolCallId: string,
  rawArgs: ToolCall["args"],
  state: LiveCallState
) => {
  const parsed = takeCallbackMessageSchema.safeParse(rawArgs);

  if (!parsed.success) {
    return blockDecision(
      toolCallId,
      "take_callback_message",
      "Missing required callback details. Collect the caller's name, 10-digit phone number, and what they need help with before logging the message."
    );
  }

  const callerName = parsed.data.callerName.trim();

  if (callerName.length === 0) {
    return blockDecision(
      toolCallId,
      "take_callback_message",
      "Caller name is required before saving a callback ticket. Ask for their name."
    );
  }

  const argPhone = parsed.data.callerPhone?.trim();

  const rawPhone =
    argPhone !== undefined && argPhone.length > 0
      ? argPhone
      : state.callerPhone;

  const normalizedPhone = normalizePhoneToE164(rawPhone);

  if (normalizedPhone === null) {
    return blockDecision(
      toolCallId,
      "take_callback_message",
      "A valid callback phone number is required before saving a callback ticket. Ask for the best 10-digit number to reach them."
    );
  }

  const notes = parsed.data.notes.trim();

  if (notes.length === 0) {
    return blockDecision(
      toolCallId,
      "take_callback_message",
      "Callback notes cannot be empty. Summarize what the caller needs help with."
    );
  }

  return {
    callerName,
    notes,
    toolCallId,
    callerPhone: normalizedPhone,
    category: parsed.data.category,
    reason: "Callback ticket validated and approved.",
    status: "approved",
    toolName: "take_callback_message",
  } satisfies GuardDecision;
};

export const evaluateToolCallPolicy = (
  toolCall: ToolCall,
  state: LiveCallState
) => {
  const toolCallId = toolCall.id ?? `${toolCall.name}-call`;

  if (toolCall.name === "send_booking_link_sms") {
    return evaluateSendBookingLinkPolicy(toolCallId, toolCall.args, state);
  }

  if (toolCall.name === "transfer_to_pro_shop") {
    return evaluateTransferPolicy(toolCallId, toolCall.args, state);
  }

  if (toolCall.name === "take_callback_message") {
    return evaluateCallbackPolicy(toolCallId, toolCall.args, state);
  }

  return blockDecision(
    toolCallId,
    toolCall.name,
    `Unknown tool "${toolCall.name}" is not permitted.`
  );
};
