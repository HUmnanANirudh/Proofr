import { describe, expect, it } from "vitest";
import { companiesFromBio, schoolsFromBio } from "./bio";

describe("schoolsFromBio", () => {
  it("finds Indian and well-known schools once", () => {
    const bio = "Studied at IIT Delhi, then an MBA at UC Berkeley. IIT Delhi alum.";
    expect(schoolsFromBio(bio).map((s) => s.school)).toEqual(["IIT Delhi", "UC Berkeley"]);
  });
  it("finds nothing in a plain bio", () =>
    expect(schoolsFromBio("Tech at wifidabba.com")).toEqual([]));
});

describe("companiesFromBio", () => {
  it("reads employers after cue words", () => {
    const bio =
      "She advised clients. Previously worked at Goldman Sachs, Samsung and Adobe to build things.";
    expect(companiesFromBio(bio).map((c) => c.name)).toEqual(
      expect.arrayContaining(["Goldman Sachs", "Samsung", "Adobe"]),
    );
  });
  it("reads ex- prefixes", () =>
    expect(companiesFromBio("ex-Google PM")).toEqual([{ name: "Google" }]));
  it("ignores sentences without a cue", () =>
    expect(companiesFromBio("building dabba.com")).toEqual([]));
});
