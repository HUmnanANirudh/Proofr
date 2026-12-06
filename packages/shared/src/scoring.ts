import type { UserProfile } from "./profile";

export const WEIGHTS = {
  college: 30,
  employer: 25,
  sector: 15,
  skills: 10,
  city: 10,
  hiring: 5,
  title: 5,
} as const;
export type ReasonKind = keyof typeof WEIGHTS;
export type Reason = { kind: ReasonKind; label: string; weight: number };

export type Candidate = {
  title: string | null;
  location: string | null;
  education: { school: string }[];
  pastCompanies: { name: string }[];
  company: {
    name: string;
    sector: string | null;
    oneLiner?: string | null;
    city: string | null;
    isHiring: boolean;
  };
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/indian institute of technology/g, "iit")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const same = (a: string, b: string) => {
  const [x, y] = [norm(a), norm(b)];
  return x.length >= 3 && y.length >= 3 && (x === y || x.includes(y) || y.includes(x));
};

/** Deterministic, explainable score (D-005): a weighted sum where every matched signal yields a reason label. */
export function scoreCandidate(
  profile: UserProfile,
  p: Candidate,
): { score: number; reasons: Reason[] } {
  const reasons: Reason[] = [];
  const add = (kind: ReasonKind, label: string) =>
    reasons.push({ kind, label, weight: WEIGHTS[kind] });

  const school = p.education.find((e) => profile.education.some((m) => same(m.school, e.school)));
  if (school) add("college", `Both ${school.school}`);

  const employer = p.pastCompanies.find((c) =>
    profile.companies.some((m) => norm(m.name) === norm(c.name)),
  );
  if (employer) add("employer", `Ex-${employer.name} like you`);

  const blurb = norm(`${p.company.sector ?? ""} ${p.company.oneLiner ?? ""}`);
  const wanted = [...profile.sectors, ...profile.interests].find(
    (t) => norm(t).length >= 3 && blurb.includes(norm(t)),
  );
  if (wanted) add("sector", `${p.company.sector ?? wanted}, which you said you want`);

  const skill = profile.skills.find(
    (s) => norm(s).length >= 2 && ` ${blurb} `.includes(` ${norm(s)} `),
  );
  if (skill) add("skills", `Your ${skill} skills fit ${p.company.name}`);

  const city = [profile.city, profile.hometown].find(
    (c) => c && [p.company.city, p.location].some((x) => x && same(c, x)),
  );
  if (city) add("city", `Both in ${city}`);

  if (p.company.isHiring) add("hiring", `${p.company.name} is hiring`);
  if (/founder|\bceo\b|\bcto\b|\bcoo\b|chief/i.test(p.title ?? ""))
    add("title", "Founder or C-level");

  return { score: reasons.reduce((n, r) => n + r.weight, 0), reasons };
}
