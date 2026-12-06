import { describe, expect, it } from "vitest";
import { templateDraft, type DraftInput } from "./template";
import { ToneSchema, wordCount } from "@coldmail/shared";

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
      { ...base, role: "product manager", facts: ["Both IIT Delhi", "Ex-Razorpay like you"] },
      {
        ...base,
        oneLiner: longOneLiner,
        facts: [
          "Fintech, which you said you want and care about deeply every day",
          "Both in Bengaluru",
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
    const { body } = templateDraft({ ...base, facts: ["Both IIT Delhi"] }, "warm");
    expect(body).toContain("Both IIT Delhi");
    expect(body).not.toMatch(/Razorpay/);
  });
});
