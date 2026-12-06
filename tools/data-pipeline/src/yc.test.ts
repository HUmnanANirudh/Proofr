import { describe, expect, it } from "vitest";
import { isActiveIndia, toRow, type YcCompany } from "./yc";

const base: YcCompany = {
  name: "X",
  url: "https://www.ycombinator.com/companies/x",
  status: "Active",
  all_locations: "Bengaluru, KA, India",
};

describe("yc filter", () => {
  it("keeps active India-HQ companies", () => expect(isActiveIndia(base)).toBe(true));
  it("drops inactive ones", () =>
    expect(isActiveIndia({ ...base, status: "Acquired" })).toBe(false));
  it("drops US HQ with an Indian office", () =>
    expect(
      isActiveIndia({ ...base, all_locations: "New York City, NY, USA; New Delhi, DL, India" }),
    ).toBe(false));
});

describe("toRow", () => {
  it("maps city and domain", () => {
    const r = toRow({ ...base, website: "https://www.x.com/about", isHiring: true });
    expect(r).toMatchObject({ city: "Bengaluru", domain: "x.com", is_hiring: "true" });
  });
  it("uses the first of several websites", () =>
    expect(toRow({ ...base, website: "https://a.io, https://b.com" })).toMatchObject({
      domain: "a.io",
      website: "https://a.io",
    }));
  it("survives a malformed website", () =>
    expect(toRow({ ...base, website: "not a url" }).domain).toBe(""));
  it("leaves city empty when only a state is given", () =>
    expect(toRow({ ...base, all_locations: "MH, India" }).city).toBe(""));
});
