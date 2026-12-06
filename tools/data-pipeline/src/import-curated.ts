import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { companies, createDb, people } from "@coldmail/db";
import { eq } from "drizzle-orm";
import { companiesFromBio, schoolsFromBio } from "./bio";
import type { CsvRow } from "./yc";

const read = async <T>(f: string) =>
  parse(await readFile(new URL(`../../../data/${f}`, import.meta.url)), { columns: true }) as T[];
const cos = await read<CsvRow>("non_yc_companies.csv");
const fs =
  await read<
    Record<"company_name" | "name" | "title" | "bio" | "linkedin_url" | "source_url", string>
  >("non_yc_founders.csv");
const n = (s: string) => s || null;

const { db, sql } = createDb(process.env.DATABASE_URL_UNPOOLED);
// Idempotent: replace only this source (people cascade with their company).
await db.delete(companies).where(eq(companies.source, "curated"));
const inserted = await db
  .insert(companies)
  .values(
    cos.map((r) => ({
      name: r.name,
      domain: n(r.domain),
      website: n(r.website),
      oneLiner: n(r.one_liner),
      sector: n(r.sector),
      stage: n(r.stage),
      batch: null,
      city: n(r.city),
      teamSize: null,
      isHiring: false,
      source: "curated",
      sourceUrl: r.source_url,
    })),
  )
  .returning({ id: companies.id, name: companies.name });
const idByName = new Map(inserted.map((c) => [c.name, c.id]));

const values = fs.flatMap((r) => {
  const companyId = idByName.get(r.company_name);
  return companyId
    ? [
        {
          companyId,
          name: r.name,
          title: n(r.title),
          bio: n(r.bio),
          education: schoolsFromBio(r.bio),
          pastCompanies: companiesFromBio(r.bio),
          linkedinUrl: n(r.linkedin_url),
          sourceUrls: [r.source_url],
        },
      ]
    : [];
});
if (values.length) await db.insert(people).values(values);
console.log(`imported ${inserted.length} curated companies and ${values.length} founders`);
await sql.end();
