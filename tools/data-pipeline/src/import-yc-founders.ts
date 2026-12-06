import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { companies, createDb, people } from "@coldmail/db";
import { eq, inArray } from "drizzle-orm";
import { companiesFromBio, schoolsFromBio } from "./bio";
import type { FounderRow } from "./founders";

const rows = parse(await readFile(new URL("../../../data/yc_founders_raw.csv", import.meta.url)), {
  columns: true,
}) as FounderRow[];
const { db, sql } = createDb(process.env.DATABASE_URL_UNPOOLED);

const cos = await db
  .select({ id: companies.id, url: companies.sourceUrl })
  .from(companies)
  .where(eq(companies.source, "yc-oss"));
const idByUrl = new Map(cos.map((c) => [c.url, c.id]));

// Idempotent: replace people for yc-oss companies only.
await db.delete(people).where(
  inArray(
    people.companyId,
    cos.map((c) => c.id),
  ),
);
const values = rows.flatMap((r) => {
  const companyId = idByUrl.get(r.company_source_url);
  return companyId
    ? [
        {
          companyId,
          name: r.name,
          title: r.title || null,
          bio: r.bio || null,
          education: schoolsFromBio(r.bio),
          pastCompanies: companiesFromBio(r.bio),
          linkedinUrl: r.linkedin_url || null, // stored as a link only (D-011)
          sourceUrls: [r.company_source_url],
        },
      ]
    : [];
});
if (values.length) await db.insert(people).values(values);
console.log(`imported ${values.length} founders`);
await sql.end();
