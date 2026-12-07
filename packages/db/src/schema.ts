import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export type Education = { school: string; degree?: string; year?: number };
export type PastCompany = { name: string; role?: string };

export const emailStatus = pgEnum("email_status", ["valid", "catch_all", "invalid", "unknown"]);

export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  domain: text("domain"),
  website: text("website"),
  oneLiner: text("one_liner"),
  sector: text("sector"),
  stage: text("stage"),
  batch: text("batch"),
  city: text("city"),
  teamSize: integer("team_size"),
  isHiring: boolean("is_hiring").notNull().default(false),
  source: text("source").notNull(),
  sourceUrl: text("source_url").notNull(),
});

export const people = pgTable("people", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  title: text("title"),
  education: jsonb("education").$type<Education[]>().notNull().default([]),
  pastCompanies: jsonb("past_companies").$type<PastCompany[]>().notNull().default([]),
  location: text("location"),
  bio: text("bio"),
  linkedinUrl: text("linkedin_url"),
  sourceUrls: text("source_urls").array().notNull().default([]),
});

export const emails = pgTable("emails", {
  id: serial("id").primaryKey(),
  personId: integer("person_id")
    .notNull()
    .references(() => people.id, { onDelete: "cascade" }),
  address: text("address").notNull(),
  pattern: text("pattern"),
  status: emailStatus("status").notNull().default("unknown"),
  method: text("method"),
  confidence: integer("confidence").notNull().default(0),
  mxProvider: text("mx_provider"),
  checkedAt: timestamp("checked_at"),
});

export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["user", "admin"] })
    .notNull()
    .default("user"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const userProfile = pgTable("user_profile", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique(),
  data: jsonb("data").notNull(),
  cvText: text("cv_text"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const drafts = pgTable("drafts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  personId: integer("person_id")
    .notNull()
    .references(() => people.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  factsUsed: jsonb("facts_used").$type<string[]>().notNull().default([]),
  tone: text("tone"),
  edited: boolean("edited").notNull().default(false),
  resumeId: text("resume_id"), // null = default resume, "none" = no attachment (D-021)
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const outreachEvents = pgTable("outreach_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  personId: integer("person_id")
    .notNull()
    .references(() => people.id, { onDelete: "cascade" }),
  draftId: integer("draft_id").references(() => drafts.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  status: text("status").notNull(),
  note: text("note"),
  followUpAt: timestamp("follow_up_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const scrapeJobStatus = pgEnum("scrape_job_status", ["queued", "running", "done", "failed"]);
export const scrapeReview = pgEnum("scrape_review", ["pending", "approved", "rejected"]);

export const scrapeJobs = pgTable("scrape_jobs", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  input: jsonb("input").notNull().default({}),
  status: scrapeJobStatus("status").notNull().default("queued"),
  progress: integer("progress").notNull().default(0),
  stats: jsonb("stats").notNull().default({}),
  log: text("log").array().notNull().default([]),
  startedAt: timestamp("started_at"),
  finishedAt: timestamp("finished_at"),
});

// Staging only: the admin panel approves rows into people/emails (S15).
export const scrapeResults = pgTable("scrape_results", {
  id: serial("id").primaryKey(),
  jobId: integer("job_id")
    .notNull()
    .references(() => scrapeJobs.id, { onDelete: "cascade" }),
  companyDomain: text("company_domain").notNull(),
  personName: text("person_name"),
  title: text("title"),
  email: text("email"),
  emailStatus: emailStatus("email_status"),
  confidence: integer("confidence").notNull().default(0),
  sourceUrl: text("source_url").notNull(),
  review: scrapeReview("review").notNull().default("pending"),
});

export const templates = pgTable("templates", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sendJobStatus = pgEnum("send_job_status", [
  "queued",
  "sending",
  "sent",
  "failed",
  "cancelled",
]);

// subject/body/resume_path are copied from the draft at scheduling time (D-025), so a send never
// depends on a draft that may have changed since.
export const sendJobs = pgTable("send_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  draftId: integer("draft_id").references(() => drafts.id, { onDelete: "set null" }),
  personId: integer("person_id")
    .notNull()
    .references(() => people.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  resumePath: text("resume_path"),
  scheduledAt: timestamp("scheduled_at").notNull(),
  status: sendJobStatus("status").notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  lastError: text("last_error"),
  sentAt: timestamp("sent_at"),
});

export const sendingSettings = pgTable("sending_settings", {
  userId: integer("user_id").primaryKey(),
  timezone: text("timezone").notNull(),
  days: integer("days").array().notNull(),
  windowStart: text("window_start").notNull(),
  windowEnd: text("window_end").notNull(),
  dailyCap: integer("daily_cap").notNull(),
  minGapS: integer("min_gap_s").notNull(),
  maxGapS: integer("max_gap_s").notNull(),
});

export const lists = pgTable("lists", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  name: text("name").notNull(),
});

export const listMembers = pgTable(
  "list_members",
  {
    listId: integer("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    personId: integer("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.listId, t.personId] })],
);
