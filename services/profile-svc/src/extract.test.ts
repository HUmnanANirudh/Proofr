import { describe, expect, it } from "vitest";
import { extractProfile, fallbackExtract } from "./extract";

const cv = `Asha Rao
asha@example.com
Product Manager at Razorpay
BTech, IIT Delhi 2016
Skills: Python, SQL, Figma`;

describe("fallbackExtract", () => {
  it("finds email, school, company and skills", () => {
    const p = fallbackExtract(cv);
    expect(p).toMatchObject({ name: "Asha Rao", email: "asha@example.com" });
    expect(p.education.map((e) => e.school)).toContain("IIT Delhi");
    expect(p.companies).toEqual([{ name: "Razorpay", role: "Product Manager" }]);
    expect(p.skills).toEqual(expect.arrayContaining(["python", "sql", "figma"]));
  });
});

describe("extractProfile", () => {
  it("falls back without an LLM and merges the answers", async () => {
    process.env.LLM_PROVIDER = "template";
    const { profile, usedLlm } = await extractProfile({
      text: cv,
      answers: {
        hometown: "Pune",
        interests: ["fintech"],
        targetRoles: ["PM"],
        sectors: ["Fintech"],
      },
    });
    expect(usedLlm).toBe(false);
    expect(profile).toMatchObject({ hometown: "Pune", sectors: ["Fintech"], targetRoles: ["PM"] });
  });
});
