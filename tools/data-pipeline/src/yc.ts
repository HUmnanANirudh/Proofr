export type YcCompany = {
  name: string;
  website?: string | null;
  all_locations?: string | null;
  one_liner?: string | null;
  team_size?: number | null;
  industry?: string | null;
  batch?: string | null;
  status?: string;
  stage?: string | null;
  isHiring?: boolean;
  url: string;
};

export const CSV_COLUMNS = [
  "name",
  "domain",
  "website",
  "one_liner",
  "sector",
  "stage",
  "batch",
  "city",
  "team_size",
  "is_hiring",
  "source_url",
] as const;
export type CsvRow = Record<(typeof CSV_COLUMNS)[number], string>;

// HQ is the first listed location; "NYC; Bengaluru" is a US company with an Indian office, so it is excluded.
const hq = (c: YcCompany) => (c.all_locations ?? "").split(";")[0]?.trim() ?? "";

export const isActiveIndia = (c: YcCompany) => c.status === "Active" && /,\s*India$/i.test(hq(c));

export function toRow(c: YcCompany): CsvRow {
  const parts = hq(c)
    .split(",")
    .map((s) => s.trim());
  const website = (c.website ?? "").split(/[,\s]+/)[0] ?? ""; // some entries list several URLs
  let domain = "";
  try {
    domain = new URL(website).hostname.replace(/^www\./, "");
  } catch {
    // malformed website: leave domain empty
  }
  return {
    name: c.name,
    domain,
    website,
    one_liner: c.one_liner ?? "",
    sector: c.industry ?? "",
    stage: c.stage ?? "",
    batch: c.batch ?? "",
    city: parts.length >= 3 ? (parts[0] ?? "") : "", // "MH, India" has a state but no city
    team_size: c.team_size ? String(c.team_size) : "",
    is_hiring: c.isHiring ? "true" : "false",
    source_url: c.url,
  };
}
