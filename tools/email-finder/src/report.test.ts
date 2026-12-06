import { describe, expect, it } from "vitest";
import { report } from "./report";
import { score } from "./score";

describe("report", () => {
  it("states plainly when SMTP was unavailable", () => {
    const md = report([{ status: "unknown", provider: "google", smtp: false }], false);
    expect(md).toContain("NOT available");
    expect(md).toContain("| unknown | 1 | 100.0% |");
  });
  it("includes ground-truth accuracy", () =>
    expect(report([], true, { total: 20, correct: 15 })).toContain("15 of 20** (75.0%)"));
});

describe("score", () => {
  it("ranks valid > catch_all > unknown", () => {
    const v = score("accepted", 0.45).confidence;
    const c = score("catch_all", 0.45).confidence;
    const u = score("unknown", 0.45).confidence;
    expect(v).toBeGreaterThan(c);
    expect(c).toBeGreaterThan(u);
  });
  it("marks rejected as invalid", () =>
    expect(score("rejected", 0.45)).toEqual({ status: "invalid", confidence: 0 }));
});
