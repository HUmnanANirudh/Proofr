import { z } from "zod";
import { wordCount } from "./compose";

export const MERGE_TAGS = ["first_name", "company", "shared_fact", "my_name"] as const;
export type MergeTag = (typeof MERGE_TAGS)[number];
export type MergeContext = Record<MergeTag, string>;

/** Replaces known {{tags}}. A tag with no value is left visible so it can't be sent by accident. */
export function renderMerge(text: string, ctx: Partial<MergeContext>): string {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, tag: string) => {
    const value = ctx[tag as MergeTag];
    return value ? value : whole;
  });
}

export const unresolvedTags = (text: string): string[] => [
  ...new Set(text.match(/\{\{\s*\w+\s*\}\}/g) ?? []),
];

export const TemplateSchema = z.object({
  id: z.number(),
  name: z.string(),
  subject: z.string(),
  body: z.string(),
});
export type Template = z.infer<typeof TemplateSchema>;
export const NewTemplateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  subject: z.string().min(1),
  body: z.string().min(1),
});

export type Check = { id: string; ok: boolean; message: string };
export type Deliverability = { score: number; checks: Check[] };

const SPAM = [
  "free",
  "guarantee",
  "guaranteed",
  "urgent",
  "act now",
  "limited time",
  "winner",
  "100%",
  "click here",
  "no obligation",
  "risk-free",
  "earn money",
];
const SHORTENERS = /\b(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly|rb\.gy)\b/i;
const OPT_OUT =
  /(not relevant|no worries|won'?t follow up|not the right|feel free to ignore|just (tell|let) me)/i;

export type CheckInput = {
  subject: string;
  body: string;
  firstName: string;
  sharedFact?: string;
  hasAttachment?: boolean;
};

/** Rule-based pre-send check (PHASE2.md §3). Score = share of passed checks, 0-100. */
export function deliverability(i: CheckInput): Deliverability {
  const words = wordCount(i.body);
  const subjectWords = wordCount(i.subject);
  const links = i.body.match(/https?:\/\/\S+|www\.\S+/gi) ?? [];
  const text = `${i.subject} ${i.body}`.toLowerCase();
  const spam = SPAM.filter((w) => new RegExp(`\\b${w.replace(/[.%]/g, "\\$&")}`, "i").test(text));
  const shouty =
    /[A-Z]{4,}/.test(i.subject.replace(/\b(CEO|CTO|COO|CPO)\b/g, "")) || /!!/.test(i.subject);
  const personal =
    i.body.toLowerCase().includes(i.firstName.toLowerCase()) &&
    (!i.sharedFact ||
      i.body.toLowerCase().includes(i.sharedFact.toLowerCase().split(/[,:]/)[0]!.trim()));

  const checks: Check[] = [
    {
      id: "length",
      ok: words >= 50 && words <= 150,
      message: `Body is ${words} words. Aim for 50 to 150.`,
    },
    {
      id: "subject",
      ok: subjectWords >= 2 && subjectWords <= 8 && !shouty,
      message: `Subject is ${subjectWords} words${shouty ? " and shouts" : ""}. Use 2 to 8 words, no all-caps or "!!".`,
    },
    {
      id: "links",
      ok: links.length <= 1 && !SHORTENERS.test(i.body),
      message: "Use at most one link, and never a link shortener.",
    },
    {
      id: "attachment",
      ok: !i.hasAttachment,
      message:
        "A first email with an attachment is more likely to be filtered. Offer to send your resume instead.",
    },
    {
      id: "spam",
      ok: spam.length === 0,
      message: spam.length ? `Spam-like words: ${spam.join(", ")}.` : "No spam-like words.",
    },
    {
      id: "personal",
      ok: personal,
      message: "Mention their first name and one thing you share.",
    },
    {
      id: "opt-out",
      ok: OPT_OUT.test(i.body),
      message: `Add a polite opt-out, such as "If this isn't relevant, just tell me and I won't follow up."`,
    },
    {
      id: "tags",
      ok: unresolvedTags(`${i.subject} ${i.body}`).length === 0,
      message: "Some {{merge tags}} have no value yet.",
    },
  ];
  return { score: Math.round((checks.filter((c) => c.ok).length / checks.length) * 100), checks };
}
