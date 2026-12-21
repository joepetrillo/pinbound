import { DAYS_OF_WEEK } from "@pinbound/db/types";
import type {
  CourseHours,
  DailyStatus,
  DayHours,
  DayOfWeek,
} from "@pinbound/db/types";

import type { DemoOverrides } from "../graphs/state.ts";

const NON_DIGIT_OR_PLUS_REGEX = /[^\d+]/gu;
const E164_REGEX = /^\+[1-9]\d{6,14}$/u;
const US_TEN_DIGIT_REGEX = /^\d{10}$/u;
const US_ELEVEN_DIGIT_REGEX = /^1\d{10}$/u;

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
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    timeZone: safeTimezone,
    weekday: "long",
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
    aerification: baseStatus.aerification,
    cartPathOnly: effectiveCartPathOnly,
    customNote: baseStatus.customNote,
    frostDelay: effectiveFrostDelay,
    isOpen: baseStatus.isOpen,
    tournamentNote: baseStatus.tournamentNote,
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
