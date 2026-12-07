import { describe, expect, it } from "vitest";
import { checkPassword, sign, verify } from "./auth";

describe("admin auth", () => {
  it("accepts a fresh token signed with the password", () => {
    expect(verify(sign("pw"), "pw")).toBe(true);
  });
  it("rejects a wrong secret, a tampered or expired token, and a missing one", () => {
    const t = sign("pw", 1_000);
    expect(verify(t, "other", 1_001)).toBe(false);
    expect(verify(`${Number(t.split(".")[0]) + 1}.${t.split(".")[1]}`, "pw", 1_001)).toBe(false);
    expect(verify(t, "pw", 1_000 + 13 * 3_600_000)).toBe(false);
    expect(verify(undefined, "pw")).toBe(false);
    expect(verify("garbage", "pw")).toBe(false);
  });
  it("is closed when ADMIN_PASSWORD is unset", () => {
    expect(verify(sign("pw"), undefined)).toBe(false);
    expect(checkPassword("pw", undefined)).toBe(false);
    expect(checkPassword("pw", "pw")).toBe(true);
    expect(checkPassword("nope", "pw")).toBe(false);
  });
});
