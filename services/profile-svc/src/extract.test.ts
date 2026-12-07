import { describe, expect, it } from "vitest";
import { extractProfile } from "./extract";

const cv = `Asha Rao
asha@example.com
Product Manager at Razorpay
BTech, IIT Delhi 2016
Skills: Python, SQL, Figma`;
const answers = {
  hometown: "Pune",
  interests: ["fintech"],
  targetRoles: ["PM"],
  sectors: ["Fintech"],
};

describe("extractProfile", () => {
  it("finds email, school, company and skills", () => {
    const p = extractProfile({ text: cv, answers });
    expect(p).toMatchObject({ name: "Asha Rao", email: "asha@example.com" });
    expect(p.education.map((e) => e.school)).toContain("IIT Delhi");
    expect(p.companies).toEqual([{ name: "Razorpay", role: "Product Manager" }]);
    expect(p.skills).toEqual(expect.arrayContaining(["python", "sql", "figma"]));
  });
  it("merges the answers over the CV", () => {
    expect(extractProfile({ text: cv, answers })).toMatchObject({
      hometown: "Pune",
      sectors: ["Fintech"],
      targetRoles: ["PM"],
    });
  });
  it("returns an empty profile for text with nothing recognisable", () => {
    expect(extractProfile({ text: "", answers }).education).toEqual([]);
  });
});
