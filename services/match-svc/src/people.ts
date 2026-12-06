import { companies, emails, people } from "@coldmail/db";
import type { PersonDetail, PersonListItem } from "@coldmail/shared";
import { desc, eq } from "drizzle-orm";
import { getDb } from "./db";

const cols = {
  id: people.id,
  name: people.name,
  title: people.title,
  location: people.location,
  education: people.education,
  pastCompanies: people.pastCompanies,
  bio: people.bio,
  linkedinUrl: people.linkedinUrl,
  sourceUrls: people.sourceUrls,
  company: companies,
  email: { address: emails.address, status: emails.status, confidence: emails.confidence },
};

// A person can have several email rows; the left join yields one row each, best confidence first.
const base = () =>
  getDb()
    .select(cols)
    .from(people)
    .innerJoin(companies, eq(people.companyId, companies.id))
    .leftJoin(emails, eq(emails.personId, people.id));

const company = (c: typeof companies.$inferSelect) => ({
  id: c.id,
  name: c.name,
  sector: c.sector,
  stage: c.stage,
  city: c.city,
  isHiring: c.isHiring,
  oneLiner: c.oneLiner,
});
type EmailRow = {
  address: string | null;
  status: "valid" | "catch_all" | "invalid" | "unknown" | null;
  confidence: number | null;
} | null;
const email = (e: EmailRow) =>
  e?.status && e.address !== null
    ? { address: e.address, status: e.status, confidence: e.confidence ?? 0 }
    : null;

export async function listPeople(): Promise<PersonListItem[]> {
  const rows = await base().orderBy(desc(emails.confidence), people.name);
  const seen = new Set<number>();
  return rows
    .filter((r) => !seen.has(r.id) && seen.add(r.id))
    .map((r) => ({
      id: r.id,
      name: r.name,
      title: r.title,
      location: r.location,
      education: r.education,
      pastCompanies: r.pastCompanies,
      company: company(r.company),
      email: r.email?.status
        ? { status: r.email.status, confidence: r.email.confidence ?? 0 }
        : null,
    }));
}

export async function getPerson(id: number): Promise<PersonDetail | null> {
  const [r] = await base().where(eq(people.id, id)).orderBy(desc(emails.confidence)).limit(1);
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    title: r.title,
    location: r.location,
    education: r.education,
    pastCompanies: r.pastCompanies,
    bio: r.bio,
    linkedinUrl: r.linkedinUrl,
    sourceUrls: r.sourceUrls,
    company: {
      ...company(r.company),
      website: r.company.website,
      teamSize: r.company.teamSize,
      sourceUrl: r.company.sourceUrl,
    },
    email: email(r.email),
  };
}
