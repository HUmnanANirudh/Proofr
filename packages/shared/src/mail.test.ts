import { describe, expect, it } from "vitest";
import { deliverability, renderMerge, unresolvedTags } from "./mail";

const good = {
  subject: "Both IIT Delhi: a question",
  body: `Hi Asha,\n\nI am Ravi, also from IIT Delhi, and I follow Acme closely. ${"I would love to learn how your team builds products and where I could help. ".repeat(4)}\n\nCould we talk for 15 minutes? If this isn't relevant, just tell me and I won't follow up.\n\nRavi`,
  firstName: "Asha",
  sharedFact: "IIT Delhi",
};
const failed = (r: ReturnType<typeof deliverability>) =>
  r.checks.filter((c) => !c.ok).map((c) => c.id);

describe("renderMerge", () => {
  it("fills known tags and leaves empty or unknown ones visible", () => {
    const out = renderMerge("Hi {{first_name}} at {{ company }}, {{shared_fact}} {{nope}}", {
      first_name: "Asha",
      company: "Acme",
      shared_fact: "",
    });
    expect(out).toBe("Hi Asha at Acme, {{shared_fact}} {{nope}}");
    expect(unresolvedTags(out)).toEqual(["{{shared_fact}}", "{{nope}}"]);
  });
});

describe("deliverability", () => {
  it("passes a good email", () => {
    expect(failed(deliverability(good))).toEqual([]);
    expect(deliverability(good).score).toBe(100);
  });
  it("flags length, subject, links, spam, attachment, opt-out and tags", () => {
    const bad = deliverability({
      subject: "FREE OFFER!!!",
      body: "Hi {{first_name}} click here https://bit.ly/x https://b.com",
      firstName: "Asha",
      hasAttachment: true,
    });
    expect(failed(bad)).toEqual(
      expect.arrayContaining([
        "length",
        "subject",
        "links",
        "attachment",
        "spam",
        "personal",
        "opt-out",
        "tags",
      ]),
    );
    expect(bad.score).toBeLessThan(30);
  });
});
