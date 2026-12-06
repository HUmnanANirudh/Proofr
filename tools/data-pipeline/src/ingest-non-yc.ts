import { writeFile } from "node:fs/promises";
import { stringify } from "csv-stringify/sync";
import { SEED } from "./non-yc-seed";
import { firstSentence, mentions, summary } from "./wiki";
import { CSV_COLUMNS, type CsvRow } from "./yc";

export const NON_YC_FOUNDER_COLUMNS = [
  "company_name",
  "name",
  "title",
  "bio",
  "linkedin_url",
  "source_url",
] as const;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const get = async (t: string) => {
  const s = await summary(t).catch(() => null);
  await sleep(1000);
  return s;
}; // 1 req/s

const companyRows: CsvRow[] = [];
const founderRows: Record<(typeof NON_YC_FOUNDER_COLUMNS)[number], string>[] = [];

for (const c of SEED) {
  const page = await get(c.wiki);
  if (!page) {
    console.warn(`skip company (no page): ${c.name}`);
    continue;
  }
  const kept: typeof founderRows = [];
  for (const f of c.founders) {
    const p = await get(f.wiki);
    if (!p) {
      console.warn(`  skip founder (no page): ${f.name}`);
      continue;
    }
    if (!mentions(p.extract, [c.name.split(" ")[0] ?? c.name, ...(c.aliases ?? [])])) {
      console.warn(`  skip founder (summary does not mention ${c.name}): ${f.name}`);
      continue;
    }
    kept.push({
      company_name: c.name,
      name: f.name,
      title: f.title ?? "Co-founder",
      bio: p.extract,
      linkedin_url: "",
      source_url: p.url,
    });
  }
  if (!kept.length) {
    console.warn(`skip company (no verified founders): ${c.name}`);
    continue;
  }
  founderRows.push(...kept);
  companyRows.push({
    name: c.name,
    domain: new URL(c.website).hostname.replace(/^www\./, ""),
    website: c.website,
    one_liner: firstSentence(page.extract),
    sector: c.sector,
    stage: "Growth",
    batch: "",
    city: c.city,
    team_size: "",
    is_hiring: "false", // hiring status is unknown for these, so it is never claimed
    source_url: page.url,
  });
}

await writeFile(
  new URL("../../../data/non_yc_companies.csv", import.meta.url),
  stringify(companyRows, { header: true, columns: [...CSV_COLUMNS] }),
);
await writeFile(
  new URL("../../../data/non_yc_founders.csv", import.meta.url),
  stringify(founderRows, { header: true, columns: [...NON_YC_FOUNDER_COLUMNS] }),
);
console.log(`wrote ${companyRows.length} companies and ${founderRows.length} founders`);
