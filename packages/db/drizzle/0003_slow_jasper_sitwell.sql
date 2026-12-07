CREATE TYPE "public"."send_job_status" AS ENUM('queued', 'sending', 'sent', 'failed', 'cancelled');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "send_jobs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer DEFAULT 1 NOT NULL,
	"draft_id" integer,
	"person_id" integer NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"resume_path" text,
	"scheduled_at" timestamp NOT NULL,
	"status" "send_job_status" DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"sent_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sending_settings" (
	"user_id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"timezone" text NOT NULL,
	"days" integer[] NOT NULL,
	"window_start" text NOT NULL,
	"window_end" text NOT NULL,
	"daily_cap" integer NOT NULL,
	"min_gap_s" integer NOT NULL,
	"max_gap_s" integer NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "send_jobs" ADD CONSTRAINT "send_jobs_draft_id_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "public"."drafts"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "send_jobs" ADD CONSTRAINT "send_jobs_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
