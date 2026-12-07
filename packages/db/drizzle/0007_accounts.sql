CREATE TABLE IF NOT EXISTS "accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'user' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "accounts_email_unique" UNIQUE("email")
);
--> statement-breakpoint
-- user 1 is the old single demo user; real accounts start at 2 so nobody inherits its test data
ALTER SEQUENCE "accounts_id_seq" RESTART WITH 2;
--> statement-breakpoint
ALTER TABLE "lists" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "send_jobs" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "sending_settings" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "templates" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "drafts" ADD COLUMN "user_id" integer NOT NULL DEFAULT 1;--> statement-breakpoint
ALTER TABLE "drafts" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "outreach_events" ADD COLUMN "user_id" integer NOT NULL DEFAULT 1;--> statement-breakpoint
ALTER TABLE "outreach_events" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user_profile" ADD COLUMN "user_id" integer NOT NULL DEFAULT 1;--> statement-breakpoint
ALTER TABLE "user_profile" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_user_id_unique" UNIQUE("user_id");