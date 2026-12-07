import type { Tone } from "@coldmail/shared";

export type DraftInput = {
  firstName: string;
  company: string;
  oneLiner: string | null;
  me: string;
  role?: string;
  facts: string[]; // founder-facing clauses for shared facts only: the draft states nothing else about either side
  tag?: string; // short subject-line form of the first shared fact
};

const clip = (s: string, n: number) => s.split(/\s+/).slice(0, n).join(" ");

/** Deterministic draft in three tones. Bodies land at roughly 85-115 words for every tone. */
export function templateDraft(i: DraftInput, tone: Tone): { subject: string; body: string } {
  const what = i.oneLiner ? `${i.company}, ${clip(i.oneLiner.replace(/\.$/, ""), 10)}` : i.company;
  const common = i.facts.slice(0, 2).map((f) => clip(f, 10));
  const ground = common.length ? ` A little common ground: ${common.join("; ")}.` : "";
  const ask = i.role ? ` I am looking for a ${i.role} role,` : " I am early in my career,";
  // The deliverability check wants 2 to 8 words, so fall back to a shorter subject when the tag is long.
  const subject =
    [
      i.tag && `${i.tag}: a quick question about ${i.company}`,
      i.tag && `${i.tag}: question about ${i.company}`,
      `A quick question about ${i.company}`,
    ].find((s): s is string => !!s && s.split(/\s+/).length <= 8) ??
    `Question about ${i.company}`.slice(0, 80);
  const optOut = "If this isn't relevant, just tell me and I won't follow up.";

  const bodies: Record<Tone, string> = {
    warm: `Hi ${i.firstName},\n\nI came across ${what}, and it stood out to me.${ground}\n\nI'm ${i.me}.${ask} and I would love to learn how your team approaches its product and engineering challenges, and where someone like me could help.\n\nWould you be open to a 15-minute call in the next couple of weeks? If it is easier, I am happy to send a summary of my work first. ${optOut}\n\nThank you for your time,\n${i.me}`,
    direct: `Hi ${i.firstName},\n\nI'm ${i.me}, and I have been following ${what}.${ground}\n\n${ask.trim().replace(/,$/, ".")} I would like to contribute to a team like yours, so I will be direct: could we do a 15-minute call in the next two weeks? I want to understand what you look for in early hires and whether my background could be useful to ${i.company}.\n\nI can send my CV and my projects beforehand. ${optOut}\n\nThanks,\n${i.me}`,
    brief: `Hi ${i.firstName},\n\nI'm ${i.me}, and I admire what ${what} is building.${ground}\n\n${ask.trim().replace(/,$/, ".")} Do you have 15 minutes for a call in the next couple of weeks? I would value a few honest pointers on what you look for in early hires, and I can send my CV and a short summary of my work before we speak so we use the time well. ${optOut}\n\nThank you,\n${i.me}`,
  };
  return { subject, body: bodies[tone] };
}
