import { readFile, writeFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import { FOUNDER_COLUMNS, parseFounders, type FounderRow } from "./founders";
import type { CsvRow } from "./yc";

// ycombinator.com/robots.txt allows /companies/<slug> (only /companies?* is disallowed). One request per second.
const DELAY_MS = 1000;
const HEADERS = { "User-Agent": "coldmail-student-project (public YC company pages, 1 req/s)" };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const companies = parse(
  await readFile(new URL("../../../data/yc_india_raw.csv", import.meta.url)),
  { columns: true },
) as CsvRow[];
const out: FounderRow[] = [];

for (const [i, c] of companies.entries()) {
  try {
    const res = await fetch(c.source_url, { headers: HEADERS });
    if (res.ok) {
      for (const f of parseFounders(await res.text()))
        out.push({ company_source_url: c.source_url, ...f });
    } else console.warn(`${c.name}: HTTP ${res.status}`);
  } catch (e) {
    console.warn(`${c.name}: ${(e as Error).message}`);
  }
  if ((i + 1) % 20 === 0) console.log(`${i + 1}/${companies.length}`);
  await sleep(DELAY_MS);
}

await writeFile(
  new URL("../../../data/yc_founders_raw.csv", import.meta.url),
  stringify(out, { header: true, columns: [...FOUNDER_COLUMNS] }),
);
console.log(
  `wrote ${out.length} founders for ${new Set(out.map((f) => f.company_source_url)).size} companies`,
);
