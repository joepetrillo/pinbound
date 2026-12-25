DELETE FROM "email_code_requests";--> statement-breakpoint
ALTER TABLE "email_code_requests" ADD COLUMN "ip_address" text;--> statement-breakpoint
ALTER TABLE "email_code_requests" DROP CONSTRAINT "email_code_requests_pkey";--> statement-breakpoint
ALTER TABLE "email_code_requests" ADD PRIMARY KEY ("email","purpose","ip_address");--> statement-breakpoint
CREATE INDEX "email_code_requests_first_requested_at_idx" ON "email_code_requests" ("first_requested_at");--> statement-breakpoint
CREATE INDEX "email_code_requests_ip_address_idx" ON "email_code_requests" ("ip_address");