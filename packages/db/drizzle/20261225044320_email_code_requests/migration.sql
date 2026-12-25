CREATE TYPE "email_code_purpose" AS ENUM('verify_email', 'reset_password');--> statement-breakpoint
CREATE TABLE "email_code_requests" (
	"email" text,
	"purpose" "email_code_purpose",
	"request_count" integer DEFAULT 1 NOT NULL,
	"first_requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_code_requests_pkey" PRIMARY KEY("email","purpose")
);
