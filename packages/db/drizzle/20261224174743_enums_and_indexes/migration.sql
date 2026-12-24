CREATE TYPE "call_channel" AS ENUM('phone', 'web_demo', 'web_test');--> statement-breakpoint
CREATE TYPE "call_intent" AS ENUM('conditions', 'rates', 'hours', 'booking_link', 'policies', 'transfer', 'callback', 'other');--> statement-breakpoint
CREATE TYPE "call_sentiment" AS ENUM('positive', 'neutral', 'frustrated');--> statement-breakpoint
CREATE TYPE "call_status" AS ENUM('active', 'completed', 'analyzed', 'failed');--> statement-breakpoint
CREATE TYPE "callback_category" AS ENUM('tee_time', 'outing', 'lost_and_found', 'lessons', 'general');--> statement-breakpoint
CREATE TYPE "callback_status" AS ENUM('open', 'resolved');--> statement-breakpoint
DROP INDEX "courses_pinbound_phone_idx";--> statement-breakpoint
ALTER TABLE "callback_tickets" ALTER COLUMN "category" SET DATA TYPE "callback_category" USING "category"::"callback_category";--> statement-breakpoint
ALTER TABLE "callback_tickets" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "callback_tickets" ALTER COLUMN "status" SET DATA TYPE "callback_status" USING "status"::"callback_status";--> statement-breakpoint
ALTER TABLE "callback_tickets" ALTER COLUMN "status" SET DEFAULT 'open'::"callback_status";--> statement-breakpoint
ALTER TABLE "calls" ALTER COLUMN "channel" SET DATA TYPE "call_channel" USING "channel"::"call_channel";--> statement-breakpoint
ALTER TABLE "calls" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "calls" ALTER COLUMN "status" SET DATA TYPE "call_status" USING "status"::"call_status";--> statement-breakpoint
ALTER TABLE "calls" ALTER COLUMN "status" SET DEFAULT 'active'::"call_status";--> statement-breakpoint
ALTER TABLE "calls" ALTER COLUMN "primary_intent" SET DATA TYPE "call_intent" USING "primary_intent"::"call_intent";--> statement-breakpoint
ALTER TABLE "calls" ALTER COLUMN "sentiment" SET DATA TYPE "call_sentiment" USING "sentiment"::"call_sentiment";--> statement-breakpoint
CREATE INDEX "callback_tickets_call_id_idx" ON "callback_tickets" ("call_id");