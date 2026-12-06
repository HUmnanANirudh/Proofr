import { describe, expect, it } from "vitest";
import { firstSentence, mentions } from "./wiki";

describe("wiki helpers", () => {
  it("takes the first sentence", () =>
    expect(firstSentence("Zerodha is a broker. It was founded in 2010.")).toBe(
      "Zerodha is a broker.",
    ));
  it("truncates a long first sentence", () =>
    expect(firstSentence("a".repeat(300)).length).toBe(200));
  it("matches the company or an alias, ignoring case", () => {
    expect(mentions("founder of Eternal (formerly zomato)", ["Zomato"])).toBe(true);
    expect(mentions("an actor", ["Zomato", "Eternal"])).toBe(false);
  });
});
