import { describe, expect, it } from "vitest";
import { UserProfileSchema } from "./profile";
import { scoreCandidate, type Candidate } from "./scoring";

const me = UserProfileSchema.parse({
  education: [{ school: "IIT Delhi" }],
  companies: [{ name: "Razorpay" }],
  sectors: ["Fintech"],
  skills: ["python"],
  city: "Bengaluru",
});
const base: Candidate = {
  title: "Engineer",
  location: null,
  education: [],
  pastCompanies: [],
  company: {
    name: "Acme",
    sector: "Healthcare",
    oneLiner: "Clinics",
    city: "Pune",
    isHiring: false,
  },
};

describe("scoreCandidate", () => {
  it("rewards the same college (aliases included)", () => {
    const r = scoreCandidate(me, {
      ...base,
      education: [{ school: "Indian Institute of Technology Delhi" }],
    });
    expect(r.score).toBe(30);
    expect(r.reasons[0]?.label).toBe("Both Indian Institute of Technology Delhi");
  });
  it("rewards a shared employer", () => {
    const r = scoreCandidate(me, { ...base, pastCompanies: [{ name: "razorpay" }] });
    expect(r.reasons.map((x) => x.label)).toEqual(["Ex-razorpay like you"]);
    expect(r.score).toBe(25);
  });
  it("scores zero with no overlap", () =>
    expect(scoreCandidate(me, base)).toEqual({ score: 0, reasons: [] }));
  it("adds sector, city, hiring and title signals", () => {
    const r = scoreCandidate(me, {
      ...base,
      title: "CEO & Co-founder",
      company: {
        name: "Payly",
        sector: "Fintech",
        oneLiner: "UPI with Python",
        city: "Bengaluru",
        isHiring: true,
      },
    });
    expect(r.reasons.map((x) => x.kind).sort()).toEqual([
      "city",
      "hiring",
      "sector",
      "skills",
      "title",
    ]);
    expect(r.score).toBe(15 + 10 + 10 + 5 + 5);
  });
});
