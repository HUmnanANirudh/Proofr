// Prior = how often Indian startup founders use each format (first@ dominates at small companies).
export const PATTERNS = [
  { id: "first", prior: 0.45, build: (f: string) => f },
  { id: "first.last", prior: 0.2, build: (f: string, l: string) => `${f}.${l}` },
  { id: "firstlast", prior: 0.1, build: (f: string, l: string) => `${f}${l}` },
  { id: "flast", prior: 0.1, build: (f: string, l: string) => `${f[0]}${l}` },
  { id: "f.last", prior: 0.05, build: (f: string, l: string) => `${f[0]}.${l}` },
] as const;

const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

export type Candidate = { address: string; pattern: string; prior: number };

export function candidates(fullName: string, domain: string): Candidate[] {
  const parts = fullName.trim().split(/\s+/);
  const first = clean(parts[0] ?? "");
  const last = clean(parts.length > 1 ? (parts[parts.length - 1] ?? "") : "");
  if (!first || !domain) return [];
  // Single-name people only have first@.
  return PATTERNS.filter((p) => last || p.id === "first").map((p) => ({
    address: `${p.build(first, last)}@${domain}`,
    pattern: p.id,
    prior: p.prior,
  }));
}
