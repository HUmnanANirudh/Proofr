import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  vector,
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
  embedding: vector("embedding", { dimensions: 384 }),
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

export const userProfile = pgTable("user_profile", {
  id: serial("id").primaryKey(),
  data: jsonb("data").notNull(),
  cvText: text("cv_text"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const drafts = pgTable("drafts", {
  id: serial("id").primaryKey(),
  personId: integer("person_id")
    .notNull()
    .references(() => people.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  factsUsed: jsonb("facts_used").$type<string[]>().notNull().default([]),
  tone: text("tone"),
  edited: boolean("edited").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const outreachEvents = pgTable("outreach_events", {
  id: serial("id").primaryKey(),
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
