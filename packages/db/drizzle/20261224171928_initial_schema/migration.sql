-- The first databases got these tables from `drizzle-kit push`, before migrations
-- existed. Every statement skips what is already there, so this file runs safely on
-- both those databases and an empty one. Later migrations don't need this.
CREATE TABLE IF NOT EXISTS "callback_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"call_id" uuid,
	"caller_name" text NOT NULL,
	"caller_phone" text NOT NULL,
	"category" text NOT NULL,
	"notes" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"livekit_room_name" text NOT NULL,
	"channel" text NOT NULL,
	"caller_phone" text,
	"status" text DEFAULT 'active' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"duration_seconds" integer,
	"transcript" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"summary" text,
	"primary_intent" text,
	"sentiment" text,
	"actions_taken" jsonb DEFAULT '{"smsSent":false,"smsSimulated":false,"transferAttempted":false,"transferSucceeded":false}'::jsonb NOT NULL,
	"latency_metrics" jsonb DEFAULT '{"turnCount":0}'::jsonb NOT NULL,
	"knowledge_gaps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"langsmith_run_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "calls_livekit_room_name_unique" UNIQUE("livekit_room_name")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "course_faqs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"slug" text NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"name" text NOT NULL,
	"timezone" text DEFAULT 'America/New_York' NOT NULL,
	"booking_url" text,
	"greeting" text NOT NULL,
	"hours" jsonb NOT NULL,
	"rates_text" text DEFAULT '' NOT NULL,
	"policies_text" text DEFAULT '' NOT NULL,
	"public_phone" text,
	"pinbound_phone" text,
	"transfer_phone" text,
	"daily_status" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "courses_organization_id_unique" UNIQUE("organization_id"),
	CONSTRAINT "courses_slug_unique" UNIQUE("slug"),
	CONSTRAINT "courses_pinbound_phone_unique" UNIQUE("pinbound_phone")
);
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "callback_tickets" ADD CONSTRAINT "callback_tickets_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
	WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "callback_tickets" ADD CONSTRAINT "callback_tickets_call_id_calls_id_fk" FOREIGN KEY ("call_id") REFERENCES "public"."calls"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
	WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "calls" ADD CONSTRAINT "calls_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
	WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "course_faqs" ADD CONSTRAINT "course_faqs_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
	WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "callback_tickets_course_status_idx" ON "callback_tickets" USING btree ("course_id","status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "calls_course_started_idx" ON "calls" USING btree ("course_id","started_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "calls_status_idx" ON "calls" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "course_faqs_course_id_idx" ON "course_faqs" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "courses_is_demo_idx" ON "courses" USING btree ("is_demo");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "courses_pinbound_phone_idx" ON "courses" USING btree ("pinbound_phone");
