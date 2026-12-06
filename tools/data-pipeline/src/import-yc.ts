import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { companies, createDb } from "@coldmail/db";
import { eq } from "drizzle-orm";
import type { CsvRow } from "./yc";

const rows = parse(await readFile(new URL("../../../data/yc_india_raw.csv", import.meta.url)), {
  columns: true,
}) as CsvRow[];
const n = (s: string) => s || null;

const { db, sql } = createDb(process.env.DATABASE_URL_UNPOOLED);
// Idempotent re-import: replace only this source's rows (people cascade with their company).
await db.delete(companies).where(eq(companies.source, "yc-oss"));
await db.insert(companies).values(
  rows.map((r) => ({
    name: r.name,
    domain: n(r.domain),
    website: n(r.website),
    oneLiner: n(r.one_liner),
    sector: n(r.sector),
    stage: n(r.stage),
    batch: n(r.batch),
    city: n(r.city),
    teamSize: r.team_size ? Number(r.team_size) : null,
    isHiring: r.is_hiring === "true",
    source: "yc-oss",
    sourceUrl: r.source_url,
  })),
);
console.log(`imported ${rows.length} companies`);
await sql.end();
