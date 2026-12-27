import {
  CALLBACK_CATEGORIES,
  CALLBACK_STATUSES,
  CALL_CHANNELS,
  CALL_INTENTS,
  CALL_SENTIMENTS,
  CALL_STATUSES,
} from "@pinbound/shared/types";
import type {
  CallActions,
  CourseHours,
  DailyStatus,
  KnowledgeGap,
  LatencyMetrics,
  TranscriptTurn,
} from "@pinbound/shared/types";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const callChannel = pgEnum("call_channel", CALL_CHANNELS);

export const callStatus = pgEnum("call_status", CALL_STATUSES);

export const callIntent = pgEnum("call_intent", CALL_INTENTS);

export const callSentiment = pgEnum("call_sentiment", CALL_SENTIMENTS);

export const callbackCategory = pgEnum(
  "callback_category",
  CALLBACK_CATEGORIES
);

export const callbackStatus = pgEnum("callback_status", CALLBACK_STATUSES);

/** A golf club: one pro shop and phone line for one or more courses. */
export const clubs = pgTable(
  "clubs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    isDemo: boolean("is_demo").default(false).notNull(),
    name: text("name").notNull(),
    timezone: text("timezone").default("America/New_York").notNull(),
    bookingUrl: text("booking_url"),
    greeting: text("greeting").notNull(),
    hours: jsonb("hours").$type<CourseHours>().notNull(),
    policiesText: text("policies_text").default("").notNull(),
    publicPhone: text("public_phone"),
    pinboundPhone: text("pinbound_phone").unique(),
    transferPhone: text("transfer_phone"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("clubs_is_demo_idx").on(table.isDemo)]
);

/**
 * Which accounts run which clubs. `userId` is a Neon Auth user ID, with no
 * foreign key because Neon owns that table.
 */
export const clubMembers = pgTable(
  "club_members",
  {
    userId: uuid("user_id").notNull(),
    clubId: uuid("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.clubId] }),
    index("club_members_club_id_idx").on(table.clubId),
  ]
);

export const emailCodePurpose = pgEnum("email_code_purpose", [
  "verify_email",
  "reset_password",
]);

/** Unused, and dropped in the next migration with its purpose enum. */
export const emailCodeRequests = pgTable(
  "email_code_requests",
  {
    email: text("email").notNull(),
    purpose: emailCodePurpose("purpose").notNull(),
    ipAddress: text("ip_address").notNull(),
    requestCount: integer("request_count").default(1).notNull(),
    firstRequestedAt: timestamp("first_requested_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.email, table.purpose, table.ipAddress] }),
    index("email_code_requests_first_requested_at_idx").on(
      table.firstRequestedAt
    ),
    index("email_code_requests_ip_address_idx").on(table.ipAddress),
  ]
);

const unusedColumnsToDropNext = {
  organizationId: text("organization_id"),
  slug: text("slug").unique(),
  isDemo: boolean("is_demo").default(false).notNull(),
  timezone: text("timezone").default("America/New_York").notNull(),
  bookingUrl: text("booking_url"),
  greeting: text("greeting"),
  hours: jsonb("hours").$type<CourseHours>(),
  policiesText: text("policies_text").default("").notNull(),
  publicPhone: text("public_phone"),
  pinboundPhone: text("pinbound_phone").unique(),
  transferPhone: text("transfer_phone"),
};

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clubId: uuid("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    ratesText: text("rates_text").default("").notNull(),
    dailyStatus: jsonb("daily_status").$type<DailyStatus>().notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    ...unusedColumnsToDropNext,
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("courses_club_id_idx").on(table.clubId),
    index("courses_is_demo_idx").on(table.isDemo),
  ]
);

export const courseFaqs = pgTable(
  "course_faqs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clubId: uuid("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    /** Replaced by `clubId`. Unused, and dropped in the next migration. */
    courseId: uuid("course_id").references(() => courses.id, {
      onDelete: "cascade",
    }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("course_faqs_club_id_idx").on(table.clubId)]
);

export const calls = pgTable(
  "calls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clubId: uuid("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    /** Replaced by `clubId`. Unused, and dropped in the next migration. */
    courseId: uuid("course_id").references(() => courses.id, {
      onDelete: "cascade",
    }),
    livekitRoomName: text("livekit_room_name").notNull().unique(),
    channel: callChannel("channel").notNull(),
    callerPhone: text("caller_phone"),
    status: callStatus("status").default("active").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    durationSeconds: integer("duration_seconds"),
    transcript: jsonb("transcript")
      .$type<TranscriptTurn[]>()
      .default([])
      .notNull(),
    summary: text("summary"),
    primaryIntent: callIntent("primary_intent"),
    sentiment: callSentiment("sentiment"),
    actionsTaken: jsonb("actions_taken")
      .$type<CallActions>()
      .default({
        smsSent: false,
        smsSimulated: false,
        transferAttempted: false,
        transferSucceeded: false,
      })
      .notNull(),
    latencyMetrics: jsonb("latency_metrics")
      .$type<LatencyMetrics>()
      .default({ turnCount: 0 })
      .notNull(),
    knowledgeGaps: jsonb("knowledge_gaps")
      .$type<KnowledgeGap[]>()
      .default([])
      .notNull(),
    langsmithRunId: text("langsmith_run_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("calls_club_started_idx").on(table.clubId, table.startedAt),
    index("calls_status_idx").on(table.status),
  ]
);

export const callbackTickets = pgTable(
  "callback_tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clubId: uuid("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    /** Replaced by `clubId`. Unused, and dropped in the next migration. */
    courseId: uuid("course_id").references(() => courses.id, {
      onDelete: "cascade",
    }),
    callId: uuid("call_id").references(() => calls.id, {
      onDelete: "set null",
    }),
    callerName: text("caller_name").notNull(),
    callerPhone: text("caller_phone").notNull(),
    category: callbackCategory("category").notNull(),
    notes: text("notes").notNull(),
    status: callbackStatus("status").default("open").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    index("callback_tickets_club_status_idx").on(table.clubId, table.status),
    index("callback_tickets_call_id_idx").on(table.callId),
  ]
);

export type Club = typeof clubs.$inferSelect;

export type NewClub = typeof clubs.$inferInsert;

export type Course = typeof courses.$inferSelect;

export type NewCourse = typeof courses.$inferInsert;

export type CourseFaq = typeof courseFaqs.$inferSelect;

export type NewCourseFaq = typeof courseFaqs.$inferInsert;

export type Call = typeof calls.$inferSelect;

export type NewCall = typeof calls.$inferInsert;

export type CallbackTicket = typeof callbackTickets.$inferSelect;

export type NewCallbackTicket = typeof callbackTickets.$inferInsert;
