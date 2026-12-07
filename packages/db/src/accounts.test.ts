import { describe, expect, it } from "vitest";
import { checkPassword, hashPassword } from "./accounts";
import { currentUser, runAs } from "./user";

describe("passwords", () => {
  it("accepts the right password and rejects others", () => {
    const stored = hashPassword("correct horse");
    expect(checkPassword("correct horse", stored)).toBe(true);
    expect(checkPassword("wrong horse", stored)).toBe(false);
  });
  it("salts, so equal passwords hash differently", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });
  it("never accepts a malformed stored value", () => {
    expect(checkPassword("x", "")).toBe(false);
    expect(checkPassword("x", "abc")).toBe(false);
  });
});

describe("user scope", () => {
  it("is the account for the call and fails outside one", async () => {
    expect(() => currentUser()).toThrow();
    expect(await runAs(5, async () => currentUser())).toBe(5);
  });
});
