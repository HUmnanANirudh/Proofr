import { UserProfileSchema, type ExtractRequest, type UserProfile } from "@coldmail/shared";

const SKILLS = [
  "python",
  "typescript",
  "javascript",
  "react",
  "node",
  "java",
  "go",
  "rust",
  "sql",
  "postgres",
  "aws",
  "docker",
  "kubernetes",
  "machine learning",
  "data science",
  "product management",
  "design",
  "marketing",
  "sales",
  "figma",
  "c++",
  "swift",
  "kotlin",
];
const SCHOOL =
  /\b(?:IIT|IIIT|NIT|BITS|IIM|IISc|ISB)\b[ -]?[A-Z][a-z]+|[A-Z][\w.& ]{2,40}\b(?:University|College|Institute of [A-Z]\w+)\b/g;

/** Regex and keyword extraction. It will miss things, so the user edits the result by hand. */
function readCv(text: string): UserProfile {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const first = lines[0] ?? "";
  const lower = text.toLowerCase();
  const education = [...new Set(text.match(SCHOOL) ?? [])].map((school) => ({
    school: school.trim(),
  }));
  const companies = lines.flatMap((l) => {
    const m = /^(.{2,60}?)\s+(?:at|@)\s+([A-Z][\w&. ]{1,40})$/.exec(l);
    return m?.[1] && m[2] ? [{ name: m[2].trim(), role: m[1].trim() }] : [];
  });
  return UserProfileSchema.parse({
    name: first.split(/\s+/).length <= 4 && !/[\d@]/.test(first) ? first : "",
    email: /[\w.+-]+@[\w-]+\.[\w.-]+/.exec(text)?.[0],
    education,
    companies,
    skills: SKILLS.filter((s) =>
      new RegExp(`(^|[^a-z+])${s.replace("+", "\\+")}([^a-z]|$)`).test(lower),
    ),
  });
}

const merge = (p: UserProfile, a: ExtractRequest["answers"]): UserProfile => ({
  ...p,
  hometown: a.hometown || p.hometown,
  city: p.city ?? (a.hometown || undefined),
  interests: a.interests,
  targetRoles: a.targetRoles,
  sectors: a.sectors,
});

export const extractProfile = (req: ExtractRequest): UserProfile =>
  merge(readCv(req.text), req.answers);
