import { describe, expect, it } from "vitest";
import { isSafeMode, resolveRecipient } from "./safe";

describe("SAFE_MODE", () => {
  it("is on by default and only off when explicitly false", () => {
    expect(isSafeMode({})).toBe(true);
    expect(isSafeMode({ SAFE_MODE: "true" })).toBe(true);
    expect(isSafeMode({ SAFE_MODE: "false" })).toBe(false);
  });
  it("redirects to TEST_RECIPIENT whatever the founder's address is", () => {
    expect(
      resolveRecipient({
        safeMode: true,
        testRecipient: "me@test.dev",
        founderAddress: "founder@real.com",
      }),
    ).toBe("me@test.dev");
    expect(resolveRecipient({ safeMode: true, testRecipient: "me@test.dev" })).toBe("me@test.dev");
  });
  it("refuses to send when safe mode has no TEST_RECIPIENT, rather than falling back to the founder", () => {
    expect(() => resolveRecipient({ safeMode: true, founderAddress: "founder@real.com" })).toThrow(
      /TEST_RECIPIENT/,
    );
  });
  it("only uses the founder's address with safe mode off", () => {
    expect(resolveRecipient({ safeMode: false, founderAddress: "founder@real.com" })).toBe(
      "founder@real.com",
    );
    expect(() => resolveRecipient({ safeMode: false })).toThrow();
  });
});
