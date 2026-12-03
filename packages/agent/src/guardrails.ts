import { env } from "node:process";

import type { ToolCall } from "@langchain/core/messages/tool";
import { DAYS_OF_WEEK } from "@pinbound/db/types";
import type {
  CourseHours,
  DailyStatus,
  DayHours,
  DayOfWeek,
} from "@pinbound/db/types";

import type { DemoOverrides, GuardDecision, LiveCallState } from "./state";
import {
  sendBookingLinkSmsSchema,
  takeCallbackMessageSchema,
  transferToProShopSchema,
} from "./tools";

const NON_DIGIT_OR_PLUS_REGEX = /[^\d+]/gu;
const E164_REGEX = /^\+[1-9]\d{6,14}$/u;
const US_TEN_DIGIT_REGEX = /^\d{10}$/u;
const US_ELEVEN_DIGIT_REGEX = /^1\d{10}$/u;
const MAX_SMS_PER_CALL = 1;

const timeFormattersByZone = new Map<string, Intl.DateTimeFormat>();

const getTimeFormatter = (timezone: string) => {
  const safeTimezone =
    timezone.trim().length > 0 ? timezone : "America/New_York";

  const cached = timeFormattersByZone.get(safeTimezone);

  if (cached !== undefined) {
    return cached;
  }

  // oxlint-disable-next-line react-doctor/js-hoist-intl -- cached per dynamic course IANA timezone in timeFormattersByZone
  const created = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTimezone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  timeFormattersByZone.set(safeTimezone, created);

  return created;
};

export interface ShopOpenResult {
  isOpen: boolean;
  dayOfWeek: DayOfWeek;
  localTime24h: string;
  todayHours: DayHours;
  reason: string;
}

const parseTimeToMinutes = (time24h: string) => {
  const parts = time24h.split(":");
  const hours = Math.trunc(Number(parts.at(0) ?? "0"));
  const minutes = Math.trunc(Number(parts.at(1) ?? "0"));

  return hours * 60 + minutes;
};

export const formatTime12h = (time24h: string) => {
  const parts = time24h.split(":");
  const rawHours = Math.trunc(Number(parts.at(0) ?? "0"));
  const minutes = Math.trunc(Number(parts.at(1) ?? "0"));
  const period = rawHours >= 12 ? "PM" : "AM";
  const normalizedHours = rawHours % 12 === 0 ? 12 : rawHours % 12;

  if (minutes === 0) {
    return `${normalizedHours} ${period}`;
  }

  return `${normalizedHours}:${String(minutes).padStart(2, "0")} ${period}`;
};

export const normalizePhoneToE164 = (raw: string | null | undefined) => {
  if (raw === null || raw === undefined) {
    return null;
  }

  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    return null;
  }

  const cleaned = trimmed.replaceAll(NON_DIGIT_OR_PLUS_REGEX, "");

  if (E164_REGEX.test(cleaned)) {
    return cleaned;
  }

  const digitsOnly = cleaned.replaceAll("+", "");

  if (US_TEN_DIGIT_REGEX.test(digitsOnly)) {
    return `+1${digitsOnly}`;
  }

  if (US_ELEVEN_DIGIT_REGEX.test(digitsOnly)) {
    return `+${digitsOnly}`;
  }

  return null;
};

export const applyDemoOverrides = (
  baseStatus: DailyStatus,
  overrides: DemoOverrides
) => {
  const effectiveFrostDelay = overrides.frostDelay ?? baseStatus.frostDelay;

  const effectiveCartPathOnly =
    overrides.cartPathOnly ?? baseStatus.cartPathOnly;

  const nextStatus: DailyStatus = {
    isOpen: baseStatus.isOpen,
    frostDelay: effectiveFrostDelay,
    cartPathOnly: effectiveCartPathOnly,
    aerification: baseStatus.aerification,
    tournamentNote: baseStatus.tournamentNote,
    customNote: baseStatus.customNote,
    updatedAt: baseStatus.updatedAt,
  };

  if (overrides.frostDelay === true) {
    nextStatus.frostDelayUntil = overrides.frostDelayUntil ?? "9:00 AM";
  } else if (
    overrides.frostDelay !== false &&
    baseStatus.frostDelayUntil !== undefined
  ) {
    nextStatus.frostDelayUntil = baseStatus.frostDelayUntil;
  }

  return nextStatus;
};

const getLocalDayAndTime = (date: Date, timezone: string) => {
  const formatter = getTimeFormatter(timezone);
  const parts = formatter.formatToParts(date);

  const weekdayRaw =
    parts.find((part) => part.type === "weekday")?.value.toLowerCase() ??
    "monday";

  const hourRaw = parts.find((part) => part.type === "hour")?.value ?? "12";
  const minuteRaw = parts.find((part) => part.type === "minute")?.value ?? "00";

  const dayOfWeek = DAYS_OF_WEEK.find((day) => day === weekdayRaw) ?? "monday";

  const localTime24h = `${hourRaw.padStart(2, "0")}:${minuteRaw.padStart(2, "0")}`;

  return { dayOfWeek, localTime24h };
};

export const isShopOpenNow = (
  hours: CourseHours,
  timezone: string,
  dailyStatus: DailyStatus,
  demoOverrides: DemoOverrides,
  now: Date
) => {
  const { dayOfWeek, localTime24h } = getLocalDayAndTime(now, timezone);
  const todayHours = hours[dayOfWeek];

  if (demoOverrides.afterHours === true) {
    return {
      dayOfWeek,
      localTime24h,
      todayHours,
      isOpen: false,
      reason:
        "After-hours demo mode is active; the pro shop is currently closed.",
    } satisfies ShopOpenResult;
  }

  if (!dailyStatus.isOpen) {
    return {
      dayOfWeek,
      localTime24h,
      todayHours,
      isOpen: false,
      reason: "The course and pro shop are marked closed today.",
    } satisfies ShopOpenResult;
  }

  if (todayHours.closed) {
    return {
      dayOfWeek,
      localTime24h,
      todayHours,
      isOpen: false,
      reason: `The pro shop is closed on ${dayOfWeek}s.`,
    } satisfies ShopOpenResult;
  }

  const nowMinutes = parseTimeToMinutes(localTime24h);
  const openMinutes = parseTimeToMinutes(todayHours.open);
  const closeMinutes = parseTimeToMinutes(todayHours.close);
  const withinHours = nowMinutes >= openMinutes && nowMinutes < closeMinutes;

  if (!withinHours) {
    return {
      dayOfWeek,
      localTime24h,
      todayHours,
      isOpen: false,
      reason: `Outside pro shop hours (open ${formatTime12h(todayHours.open)} to ${formatTime12h(todayHours.close)} today).`,
    } satisfies ShopOpenResult;
  }

  return {
    dayOfWeek,
    localTime24h,
    todayHours,
    isOpen: true,
    reason: `Pro shop is open until ${formatTime12h(todayHours.close)} today.`,
  } satisfies ShopOpenResult;
};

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
    return {
      toolCallId,
      toolName: "send_booking_link_sms",
      status: "blocked",
      reason:
        "No online booking URL is configured for this course. Offer to take a callback message instead.",
    } satisfies GuardDecision;
  }

  if (state.smsCount >= MAX_SMS_PER_CALL) {
    return {
      toolCallId,
      toolName: "send_booking_link_sms",
      status: "blocked",
      reason:
        "Policy block: A booking link text was already sent during this call (maximum 1 SMS per call). Politely remind the caller to check their messages.",
    } satisfies GuardDecision;
  }

  const parsed = sendBookingLinkSmsSchema.safeParse(rawArgs);

  if (!parsed.success || !parsed.data.confirmedByCaller) {
    return {
      toolCallId,
      toolName: "send_booking_link_sms",
      status: "blocked",
      reason:
        "Policy block: Caller has not explicitly confirmed they want a text message yet. Ask the caller for permission before sending the booking link.",
    } satisfies GuardDecision;
  }

  const argPhone = parsed.data.phoneNumber?.trim();

  const rawPhone =
    argPhone !== undefined && argPhone.length > 0
      ? argPhone
      : state.callerPhone;

  const normalizedPhone = normalizePhoneToE164(rawPhone);

  if (normalizedPhone === null) {
    return {
      toolCallId,
      toolName: "send_booking_link_sms",
      status: "blocked",
      reason:
        "Policy block: Missing or invalid mobile phone number. Ask the caller for a valid 10-digit mobile number to text the booking link.",
    } satisfies GuardDecision;
  }

  const liveSmsEnabled = env.TWILIO_SMS_ENABLED === "true";
  const shouldSimulate = state.channel !== "phone" || !liveSmsEnabled;

  return {
    toolCallId,
    toolName: "send_booking_link_sms",
    status: shouldSimulate ? "simulated" : "approved",
    reason: shouldSimulate
      ? "Simulated booking link SMS approved for browser demo or test mode."
      : "Live Twilio booking link SMS approved.",
    phoneNumber: normalizedPhone,
    bookingUrl: course.bookingUrl,
    courseName: course.name,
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
    return {
      toolCallId,
      toolName: "transfer_to_pro_shop",
      status: "blocked",
      reason:
        "Live phone transfer is only available on telephone calls, not in browser mode. Apologize briefly and offer to take a callback message for the pro shop staff.",
    } satisfies GuardDecision;
  }

  if (!state.shopOpen) {
    return {
      toolCallId,
      toolName: "transfer_to_pro_shop",
      status: "blocked",
      reason: `Cannot transfer right now: ${state.shopHoursSummary} Offer to take a callback message so the pro shop can call back when they open.`,
    } satisfies GuardDecision;
  }

  const normalizedTransferPhone = normalizePhoneToE164(
    course?.transferPhone ?? null
  );

  if (normalizedTransferPhone === null) {
    return {
      toolCallId,
      toolName: "transfer_to_pro_shop",
      status: "blocked",
      reason:
        "No direct pro shop transfer line is configured for this course. Offer to take a callback message so staff can return their call shortly.",
    } satisfies GuardDecision;
  }

  return {
    callerReason,
    toolCallId,
    toolName: "transfer_to_pro_shop",
    status: "approved",
    reason:
      "Pro shop is open and transfer line is configured; transfer approved.",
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
    return {
      toolCallId,
      toolName: "take_callback_message",
      status: "blocked",
      reason:
        "Missing required callback details. Collect the caller's name, 10-digit phone number, and what they need help with before logging the message.",
    } satisfies GuardDecision;
  }

  const callerName = parsed.data.callerName.trim();

  if (callerName.length === 0) {
    return {
      toolCallId,
      toolName: "take_callback_message",
      status: "blocked",
      reason:
        "Caller name is required before saving a callback ticket. Ask for their name.",
    } satisfies GuardDecision;
  }

  const argPhone = parsed.data.callerPhone?.trim();

  const rawPhone =
    argPhone !== undefined && argPhone.length > 0
      ? argPhone
      : state.callerPhone;

  const normalizedPhone = normalizePhoneToE164(rawPhone);

  if (normalizedPhone === null) {
    return {
      toolCallId,
      toolName: "take_callback_message",
      status: "blocked",
      reason:
        "A valid callback phone number is required before saving a callback ticket. Ask for the best 10-digit number to reach them.",
    } satisfies GuardDecision;
  }

  const notes = parsed.data.notes.trim();

  if (notes.length === 0) {
    return {
      toolCallId,
      toolName: "take_callback_message",
      status: "blocked",
      reason:
        "Callback notes cannot be empty. Summarize what the caller needs help with.",
    } satisfies GuardDecision;
  }

  return {
    callerName,
    notes,
    toolCallId,
    toolName: "take_callback_message",
    status: "approved",
    reason: "Callback ticket validated and approved.",
    callerPhone: normalizedPhone,
    category: parsed.data.category,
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

  return {
    toolCallId,
    toolName: toolCall.name,
    status: "blocked",
    reason: `Unknown tool "${toolCall.name}" is not permitted.`,
  } satisfies GuardDecision;
};
