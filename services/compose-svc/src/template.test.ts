import { describe, expect, it } from "vitest";
import { templateDraft, type DraftInput } from "./template";
import { deliverability, ToneSchema, wordCount } from "@coldmail/shared";

const TONES = ToneSchema.options;

const base: DraftInput = {
  firstName: "Asha",
  company: "Payly",
  oneLiner: "UPI payments for small shops.",
  me: "Rohan",
  facts: [],
};
const longOneLiner = "word ".repeat(40).trim();

describe("templateDraft", () => {
  it.each(TONES)("%s stays within 80-120 words across inputs", (tone) => {
    const variants: DraftInput[] = [
      base,
      { ...base, oneLiner: null },
      {
        ...base,
        role: "product manager",
        facts: ["we both went to IIT Delhi", "we have both worked at Razorpay"],
      },
      {
        ...base,
        oneLiner: longOneLiner,
        facts: [
          "I am interested in fintech and care about it deeply every single day",
          "we are both in Bengaluru",
        ],
        role: "backend engineer",
      },
    ];
    for (const v of variants) {
      const n = wordCount(templateDraft(v, tone).body);
      expect(n).toBeGreaterThanOrEqual(80);
      expect(n).toBeLessThanOrEqual(120);
    }
  });
  it("only mentions the facts it was given", () => {
    const { body } = templateDraft({ ...base, facts: ["we both went to IIT Delhi"] }, "warm");
    expect(body).toContain("we both went to IIT Delhi");
    expect(body).not.toMatch(/Razorpay/);
  });
  it.each(TONES)("%s never says what the app says to the user, and offers an opt-out", (tone) => {
    const { subject, body } = templateDraft(
      { ...base, tag: "Fintech", facts: ["I am interested in fintech"] },
      tone,
    );
    expect(`${subject} ${body}`).not.toMatch(/you said you want|Ex-\S+ like you/i);
    expect(
      deliverability({ subject, body, firstName: "Asha", sharedFact: "fintech" }).checks.find(
        (c) => c.id === "opt-out",
      )?.ok,
    ).toBe(true);
    expect(subject).toBe("Fintech: a quick question about Payly");
    expect(
      templateDraft({ ...base, tag: "Fellow Indian Institute of Technology alum" }, tone).subject,
    ).toBe("A quick question about Payly");
  });
});
