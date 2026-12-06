// Heuristic, best-effort facts from a free-text founder bio. Misses are fine; false positives are not,
// so patterns stay narrow. Hand curation (S2) overrides these.
const INDIAN = /\b(?:IIT|IIIT|NIT|BITS|IIM|IISc|ISB)\b[ -]?(?:[A-Z][a-z]+)?/g;
const WELL_KNOWN =
  /\b(?:MIT|Stanford|Harvard|Wharton|INSEAD|Carnegie Mellon|UC Berkeley|Berkeley|Oxford|Cambridge)\b/g;
const GENERIC =
  /\b(?:University of [A-Z][a-z]+(?: [A-Z][a-z]+)?|[A-Z][a-z]+ (?:University|College))\b/g;

export function schoolsFromBio(bio: string): { school: string }[] {
  const found = [
    ...(bio.match(INDIAN) ?? []),
    ...(bio.match(WELL_KNOWN) ?? []),
    ...(bio.match(GENERIC) ?? []),
  ];
  return [...new Set(found.map((s) => s.trim()))].map((school) => ({ school }));
}

const CUE =
  /(?:previously|formerly|worked|experience|prior to|before (?:starting|founding)|roles?)[^.;]*?\b(?:at|with)\s+([^.;]+)/gi;

export function companiesFromBio(bio: string): { name: string }[] {
  const names = new Set<string>();
  for (const m of bio.matchAll(CUE)) {
    for (const part of (m[1] ?? "")
      .split(/\s+(?:to|who|that|where|while|in|for)\b/)[0]!
      .split(/,|\band\b|&/)) {
      const name = part.replace(/^(?:the|a)\s+/i, "").trim();
      if (/^[A-Z][\w.&'-]*(?: [A-Z][\w.&'-]*){0,2}$/.test(name) && name.length <= 30)
        names.add(name);
    }
  }
  for (const m of bio.matchAll(/\bex-([A-Z][\w&-]+)/g)) if (m[1]) names.add(m[1]);
  return [...names].map((name) => ({ name }));
}
