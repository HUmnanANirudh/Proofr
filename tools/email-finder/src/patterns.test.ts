import { describe, expect, it } from "vitest";
import { candidates } from "./patterns";

describe("candidates", () => {
  it("generates the five formats, most likely first", () => {
    expect(candidates("Harshil Mathur", "razorpay.com").map((c) => c.address)).toEqual([
      "harshil@razorpay.com",
      "harshil.mathur@razorpay.com",
      "harshilmathur@razorpay.com",
      "hmathur@razorpay.com",
      "h.mathur@razorpay.com",
    ]);
  });
  it("strips accents and punctuation", () =>
    expect(candidates("José O'Neil", "x.io")[1]?.address).toBe("jose.oneil@x.io"));
  it("single names only get first@", () =>
    expect(candidates("Madonna", "x.io").map((c) => c.pattern)).toEqual(["first"]));
  it("returns nothing without a domain", () => expect(candidates("A B", "")).toEqual([]));
});
