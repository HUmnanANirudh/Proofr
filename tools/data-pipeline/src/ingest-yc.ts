import { mkdir, writeFile } from "node:fs/promises";
import { stringify } from "csv-stringify/sync";
import { CSV_COLUMNS, isActiveIndia, toRow, type YcCompany } from "./yc";

// Open yc-oss dataset on GitHub Pages (no robots.txt; published for reuse).
const URL_ALL = "https://yc-oss.github.io/api/companies/all.json";
const OUT = new URL("../../../data/yc_india_raw.csv", import.meta.url);

const res = await fetch(URL_ALL);
if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
const rows = ((await res.json()) as YcCompany[]).filter(isActiveIndia).map(toRow);

await mkdir(new URL("./", OUT), { recursive: true });
await writeFile(OUT, stringify(rows, { header: true, columns: [...CSV_COLUMNS] }));
console.log(`wrote ${rows.length} active India-HQ YC companies to data/yc_india_raw.csv`);
