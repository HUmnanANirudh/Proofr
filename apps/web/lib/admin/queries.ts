import "server-only";
import { companies, createDb, emails, people, scrapeResults } from "@coldmail/db";
import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { toCsv } from "./csv";

let cached: ReturnType<typeof createDb>["db"] | undefined;
const getDb = () => (cached ??= createDb().db);

export async function stats() {
  const db = getDb();
  const one = async (t: typeof companies | typeof people | typeof emails) =>
    (await db.select({ n: count() }).from(t))[0]!.n;
  const byStatus = await db
    .select({ key: emails.status, n: count() })
    .from(emails)
    .groupBy(emails.status);
  const byProvider = await db
    .select({
      key: emails.mxProvider,
      n: count(),
      valid: sql<number>`count(*) filter (where ${emails.status} = 'valid')`,
    })
    .from(emails)
    .groupBy(emails.mxProvider);
  const [pending] = await db
    .select({ n: count() })
    .from(scrapeResults)
    .where(eq(scrapeResults.review, "pending"));
  const total = byStatus.reduce((a, r) => a + r.n, 0);
  const valid = byStatus.find((r) => r.key === "valid")?.n ?? 0;
  return {
    companies: await one(companies),
    people: await one(people),
    emails: total,
    pendingReview: pending!.n,
    verifiedPct: total ? Math.round((valid * 1000) / total) / 10 : 0,
    byStatus: byStatus.map((r) => ({ key: r.key, n: r.n })),
    byProvider: byProvider.map((r) => ({
      key: r.key ?? "unknown",
      n: r.n,
      valid: Number(r.valid),
    })),
  };
}

export type Staged = typeof scrapeResults.$inferSelect;

export async function pendingResults(): Promise<Staged[]> {
  return getDb()
    .select()
    .from(scrapeResults)
    .where(eq(scrapeResults.review, "pending"))
    .orderBy(scrapeResults.companyDomain, desc(scrapeResults.confidence))
    .limit(500);
}

export async function review(ids: number[], action: "approve" | "reject") {
  const db = getDb();
  if (action === "reject") {
    await db
      .update(scrapeResults)
      .set({ review: "rejected" })
      .where(inArray(scrapeResults.id, ids));
    return { approved: 0, rejected: ids.length, skipped: [] as string[] };
  }
  const rows = await db
    .select()
    .from(scrapeResults)
    .where(and(inArray(scrapeResults.id, ids), eq(scrapeResults.review, "pending")));
  const skipped: string[] = [];
  let approved = 0;
  for (const r of rows) {
    if (r.personName) {
      const [company] = await db
        .select({ id: companies.id })
        .from(companies)
        .where(eq(companies.domain, r.companyDomain));
      if (!company) {
        skipped.push(`${r.personName}: no company for ${r.companyDomain}`);
        continue;
      }
      const [known] = await db
        .select()
        .from(people)
        .where(and(eq(people.companyId, company.id), ilike(people.name, r.personName)));
      const personId =
        known?.id ??
        (
          await db
            .insert(people)
            .values({
              companyId: company.id,
              name: r.personName,
              title: r.title,
              sourceUrls: [r.sourceUrl],
            })
            .returning({ id: people.id })
        )[0]!.id;
      if (known && !known.sourceUrls.includes(r.sourceUrl))
        await db
          .update(people)
          .set({ sourceUrls: [...known.sourceUrls, r.sourceUrl] })
          .where(eq(people.id, known.id));
      if (r.email && r.emailStatus) {
        await db
          .delete(emails)
          .where(and(eq(emails.personId, personId), eq(emails.method, "scraper")));
        await db.insert(emails).values({
          personId,
          address: r.email,
          status: r.emailStatus,
          method: "scraper",
          confidence: r.confidence,
          checkedAt: new Date(),
        });
      }
    }
    await db.update(scrapeResults).set({ review: "approved" }).where(eq(scrapeResults.id, r.id));
    approved++;
  }
  return { approved, rejected: 0, skipped };
}

export const TABLES = {
  companies: {
    table: companies,
    search: [companies.name, companies.domain, companies.sector],
    columns: [
      "id",
      "name",
      "domain",
      "oneLiner",
      "sector",
      "stage",
      "city",
      "teamSize",
      "isHiring",
      "source",
    ],
    editable: ["name", "domain", "oneLiner", "sector", "stage", "city"],
  },
  people: {
    table: people,
    search: [people.name, people.title],
    columns: ["id", "companyId", "name", "title", "location", "linkedinUrl"],
    editable: ["name", "title", "location"],
  },
  emails: {
    table: emails,
    search: [emails.address],
    columns: [
      "id",
      "personId",
      "address",
      "status",
      "method",
      "confidence",
      "mxProvider",
      "checkedAt",
    ],
    editable: ["address", "status"],
  },
} as const;
export type TableName = keyof typeof TABLES;
export const isTable = (t: string): t is TableName => t in TABLES;

export async function browse(name: TableName, q: string, limit = 100, offset = 0) {
  const t = TABLES[name];
  const where = q
    ? or(...t.search.map((c) => ilike(c, `%${q.replace(/[%_]/g, "\\$&")}%`)))
    : undefined;
  const rows = (await getDb()
    .select()
    .from(t.table as typeof companies)
    .where(where)
    .orderBy(t.table.id)
    .limit(limit)
    .offset(offset)) as Record<string, unknown>[];
  return {
    columns: [...t.columns],
    editable: [...t.editable],
    rows: rows.map((r) => Object.fromEntries(t.columns.map((c) => [c, r[c]]))),
  };
}

export async function exportCsv(name: TableName, q: string) {
  const { columns, rows } = await browse(name, q, 100_000);
  return toCsv(rows, columns);
}

const EMAIL_STATUSES = ["valid", "catch_all", "invalid", "unknown"];

/** Inline edit of one whitelisted text column. */
export async function updateCell(name: TableName, id: number, column: string, value: string) {
  const t = TABLES[name];
  if (!(t.editable as readonly string[]).includes(column))
    throw new Error("that column is not editable");
  if (name === "emails" && column === "status" && !EMAIL_STATUSES.includes(value))
    throw new Error("unknown status");
  if (name === "emails" && column === "address" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))
    throw new Error("not an email address");
  if (column === "name" && !value.trim()) throw new Error("name cannot be empty");
  const set = { [column]: value.trim() || null } as Record<string, string | null>;
  const done = await getDb()
    .update(t.table as typeof companies)
    .set(set)
    .where(eq(t.table.id, id))
    .returning({ id: t.table.id });
  return done.length > 0;
}
