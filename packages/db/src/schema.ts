import type {
  CallActions,
  CallChannel,
  CallIntent,
  CallSentiment,
  CallStatus,
  CallbackCategory,
  CallbackStatus,
  CourseHours,
  DailyStatus,
  KnowledgeGap,
  LatencyMetrics,
  TranscriptTurn,
} from "@pinbound/shared/types";
import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: text("organization_id").notNull().unique(),
    slug: text("slug").notNull().unique(),
    isDemo: boolean("is_demo").default(false).notNull(),
    name: text("name").notNull(),
    timezone: text("timezone").default("America/New_York").notNull(),
    bookingUrl: text("booking_url"),
    greeting: text("greeting").notNull(),
    hours: jsonb("hours").$type<CourseHours>().notNull(),
    ratesText: text("rates_text").default("").notNull(),
    policiesText: text("policies_text").default("").notNull(),
    publicPhone: text("public_phone"),
    pinboundPhone: text("pinbound_phone").unique(),
    transferPhone: text("transfer_phone"),
    dailyStatus: jsonb("daily_status").$type<DailyStatus>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("courses_is_demo_idx").on(table.isDemo),
    index("courses_pinbound_phone_idx").on(table.pinboundPhone),
  ]
);

export const courseFaqs = pgTable(
  "course_faqs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("course_faqs_course_id_idx").on(table.courseId)]
);

export const calls = pgTable(
  "calls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    livekitRoomName: text("livekit_room_name").notNull().unique(),
    channel: text("channel").$type<CallChannel>().notNull(),
    callerPhone: text("caller_phone"),
    status: text("status").$type<CallStatus>().default("active").notNull(),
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
    primaryIntent: text("primary_intent").$type<CallIntent>(),
    sentiment: text("sentiment").$type<CallSentiment>(),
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
    index("calls_course_started_idx").on(table.courseId, table.startedAt),
    index("calls_status_idx").on(table.status),
  ]
);

export const callbackTickets = pgTable(
  "callback_tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    callId: uuid("call_id").references(() => calls.id, {
      onDelete: "set null",
    }),
    callerName: text("caller_name").notNull(),
    callerPhone: text("caller_phone").notNull(),
    category: text("category").$type<CallbackCategory>().notNull(),
    notes: text("notes").notNull(),
    status: text("status").$type<CallbackStatus>().default("open").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    index("callback_tickets_course_status_idx").on(
      table.courseId,
      table.status
    ),
  ]
);

export const coursesRelations = relations(courses, ({ many }) => ({
  faqs: many(courseFaqs),
  calls: many(calls),
  callbackTickets: many(callbackTickets),
}));

export const courseFaqsRelations = relations(courseFaqs, ({ one }) => ({
  course: one(courses, {
    fields: [courseFaqs.courseId],
    references: [courses.id],
  }),
}));

export const callsRelations = relations(calls, ({ one, many }) => ({
  course: one(courses, {
    fields: [calls.courseId],
    references: [courses.id],
  }),
  callbackTickets: many(callbackTickets),
}));

export const callbackTicketsRelations = relations(
  callbackTickets,
  ({ one }) => ({
    course: one(courses, {
      fields: [callbackTickets.courseId],
      references: [courses.id],
    }),
    call: one(calls, {
      fields: [callbackTickets.callId],
      references: [calls.id],
    }),
  })
);

export type Course = typeof courses.$inferSelect;

export type NewCourse = typeof courses.$inferInsert;

export type CourseFaq = typeof courseFaqs.$inferSelect;

export type NewCourseFaq = typeof courseFaqs.$inferInsert;

export type Call = typeof calls.$inferSelect;

export type NewCall = typeof calls.$inferInsert;

export type CallbackTicket = typeof callbackTickets.$inferSelect;

export type NewCallbackTicket = typeof callbackTickets.$inferInsert;
