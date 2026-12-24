CREATE TABLE "club_members" (
	"user_id" uuid PRIMARY KEY,
	"club_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clubs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"is_demo" boolean DEFAULT false NOT NULL,
	"name" text NOT NULL,
	"timezone" text DEFAULT 'America/New_York' NOT NULL,
	"booking_url" text,
	"greeting" text NOT NULL,
	"hours" jsonb NOT NULL,
	"policies_text" text DEFAULT '' NOT NULL,
	"public_phone" text,
	"pinbound_phone" text UNIQUE,
	"transfer_phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "courses" DROP CONSTRAINT "courses_organization_id_unique";--> statement-breakpoint
DROP INDEX "callback_tickets_course_status_idx";--> statement-breakpoint
DROP INDEX "calls_course_started_idx";--> statement-breakpoint
DROP INDEX "course_faqs_course_id_idx";--> statement-breakpoint
ALTER TABLE "callback_tickets" ADD COLUMN "club_id" uuid;--> statement-breakpoint
ALTER TABLE "calls" ADD COLUMN "club_id" uuid;--> statement-breakpoint
ALTER TABLE "course_faqs" ADD COLUMN "club_id" uuid;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "club_id" uuid;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Each existing course becomes a club with that one course. The club reuses the
-- course's ID, so its FAQs, calls and callbacks can be matched to it directly.
INSERT INTO "clubs" ("id", "is_demo", "name", "timezone", "booking_url", "greeting", "hours", "policies_text", "public_phone", "pinbound_phone", "transfer_phone", "created_at", "updated_at")
SELECT "id", "is_demo", "name", "timezone", "booking_url", "greeting", "hours", "policies_text", "public_phone", "pinbound_phone", "transfer_phone", "created_at", "updated_at" FROM "courses";
--> statement-breakpoint
UPDATE "courses" SET "club_id" = "id";
--> statement-breakpoint
UPDATE "course_faqs" SET "club_id" = "course_id";
--> statement-breakpoint
UPDATE "calls" SET "club_id" = "course_id";
--> statement-breakpoint
UPDATE "callback_tickets" SET "club_id" = "course_id";
--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "club_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "course_faqs" ALTER COLUMN "club_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "calls" ALTER COLUMN "club_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "callback_tickets" ALTER COLUMN "club_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "callback_tickets" ALTER COLUMN "course_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "calls" ALTER COLUMN "course_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "course_faqs" ALTER COLUMN "course_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "organization_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "slug" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "greeting" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "hours" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "callback_tickets_club_status_idx" ON "callback_tickets" ("club_id","status");--> statement-breakpoint
CREATE INDEX "calls_club_started_idx" ON "calls" ("club_id","started_at");--> statement-breakpoint
CREATE INDEX "club_members_club_id_idx" ON "club_members" ("club_id");--> statement-breakpoint
CREATE INDEX "clubs_is_demo_idx" ON "clubs" ("is_demo");--> statement-breakpoint
CREATE INDEX "course_faqs_club_id_idx" ON "course_faqs" ("club_id");--> statement-breakpoint
CREATE INDEX "courses_club_id_idx" ON "courses" ("club_id");--> statement-breakpoint
ALTER TABLE "callback_tickets" ADD CONSTRAINT "callback_tickets_club_id_clubs_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "calls" ADD CONSTRAINT "calls_club_id_clubs_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "club_members" ADD CONSTRAINT "club_members_club_id_clubs_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "course_faqs" ADD CONSTRAINT "course_faqs_club_id_clubs_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_club_id_clubs_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id") ON DELETE CASCADE;