import { z } from "zod";

export const DAYS_OF_WEEK = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

const TIME_24H_REGEX = /^\d{2}:\d{2}$/u;

export const dayHoursSchema = z.object({
  open: z.string().regex(TIME_24H_REGEX, "Use HH:MM 24-hour format"),
  close: z.string().regex(TIME_24H_REGEX, "Use HH:MM 24-hour format"),
  closed: z.boolean().default(false),
});

export type DayHours = z.infer<typeof dayHoursSchema>;

export const courseHoursSchema = z.object({
  monday: dayHoursSchema,
  tuesday: dayHoursSchema,
  wednesday: dayHoursSchema,
  thursday: dayHoursSchema,
  friday: dayHoursSchema,
  saturday: dayHoursSchema,
  sunday: dayHoursSchema,
});

export type CourseHours = z.infer<typeof courseHoursSchema>;

export const dailyStatusSchema = z.object({
  isOpen: z.boolean().default(true),
  frostDelay: z.boolean().default(false),
  frostDelayUntil: z.string().max(40).optional(),
  cartPathOnly: z.boolean().default(false),
  aerification: z.boolean().default(false),
  tournamentNote: z.string().max(240).optional(),
  customNote: z.string().max(320).optional(),
  updatedAt: z.string(),
});

export type DailyStatus = z.infer<typeof dailyStatusSchema>;

export const CALL_CHANNELS = ["phone", "web_demo", "web_test"] as const;

export type CallChannel = (typeof CALL_CHANNELS)[number];

export const CALL_STATUSES = [
  "active",
  "completed",
  "analyzed",
  "failed",
] as const;

export type CallStatus = (typeof CALL_STATUSES)[number];

export const CALL_INTENTS = [
  "conditions",
  "rates",
  "hours",
  "booking_link",
  "policies",
  "transfer",
  "callback",
  "other",
] as const;

export type CallIntent = (typeof CALL_INTENTS)[number];

export const CALL_SENTIMENTS = ["positive", "neutral", "frustrated"] as const;

export type CallSentiment = (typeof CALL_SENTIMENTS)[number];

export const CALLBACK_CATEGORIES = [
  "tee_time",
  "outing",
  "lost_and_found",
  "lessons",
  "general",
] as const;

export type CallbackCategory = (typeof CALLBACK_CATEGORIES)[number];

export const CALLBACK_STATUSES = ["open", "resolved"] as const;

export type CallbackStatus = (typeof CALLBACK_STATUSES)[number];

export const transcriptTurnSchema = z.object({
  role: z.enum(["caller", "agent"]),
  text: z.string(),
  timestamp: z.string(),
});

export type TranscriptTurn = z.infer<typeof transcriptTurnSchema>;

export const callActionsSchema = z.object({
  smsSent: z.boolean().default(false),
  smsSimulated: z.boolean().default(false),
  smsRecipient: z.string().optional(),
  transferAttempted: z.boolean().default(false),
  transferSucceeded: z.boolean().default(false),
  callbackTicketId: z.string().optional(),
});

export type CallActions = z.infer<typeof callActionsSchema>;

export const latencyMetricsSchema = z.object({
  avgSttMs: z.number().nonnegative().optional(),
  avgLlmTtftMs: z.number().nonnegative().optional(),
  avgTtsTtfbMs: z.number().nonnegative().optional(),
  avgE2eMs: z.number().nonnegative().optional(),
  turnCount: z.number().int().nonnegative().default(0),
});

export type LatencyMetrics = z.infer<typeof latencyMetricsSchema>;

export const knowledgeGapSchema = z.object({
  question: z.string(),
  suggestedFaqQuestion: z.string(),
  resolved: z.boolean().default(false),
});

export type KnowledgeGap = z.infer<typeof knowledgeGapSchema>;

export const DEFAULT_COURSE_HOURS: CourseHours = {
  monday: { open: "06:30", close: "19:00", closed: false },
  tuesday: { open: "06:30", close: "19:00", closed: false },
  wednesday: { open: "06:30", close: "19:00", closed: false },
  thursday: { open: "06:30", close: "19:00", closed: false },
  friday: { open: "06:30", close: "19:30", closed: false },
  saturday: { open: "06:00", close: "19:30", closed: false },
  sunday: { open: "06:00", close: "19:00", closed: false },
};

export const createDefaultDailyStatus = () =>
  ({
    isOpen: true,
    frostDelay: false,
    cartPathOnly: false,
    aerification: false,
    updatedAt: new Date().toISOString(),
  }) satisfies DailyStatus;

export interface CourseFaqItem {
  question: string;
  answer: string;
}

export interface CourseDetails {
  id: string;
  name: string;
  ratesText: string;
  dailyStatus: DailyStatus;
}

/** One pro shop and its courses. Everything outside `courses` is shared. */
export interface ClubContext {
  id: string;
  isDemo: boolean;
  name: string;
  timezone: string;
  bookingUrl: string | null;
  greeting: string;
  hours: CourseHours;
  policiesText: string;
  publicPhone: string | null;
  pinboundPhone: string | null;
  transferPhone: string | null;
  courses: CourseDetails[];
  faqs: CourseFaqItem[];
}

export const demoOverridesSchema = z.object({
  frostDelay: z.boolean().optional(),
  frostDelayUntil: z.string().max(40).optional(),
  cartPathOnly: z.boolean().optional(),
  afterHours: z.boolean().optional(),
});

export type DemoOverrides = z.infer<typeof demoOverridesSchema>;

export interface SmsPreview {
  to: string;
  body: string;
  bookingUrl: string;
  simulated: boolean;
  sentAt: string;
}
