import { describe, expect, it } from "vitest";
import { sign, verify } from "./session";

const KEY = "test-key";
const ana = { id: 7, email: "ana+x@example.com", role: "user" as const };

describe("session token", () => {
  it("round-trips the account", () => {
    expect(verify(sign(ana, 0, KEY)!, 1, KEY)).toEqual(ana);
  });
  it("rejects a tampered role or id", () => {
    const [id, , ...rest] = sign(ana, 0, KEY)!.split(".");
    expect(verify([id, "admin", ...rest].join("."), 1, KEY)).toBeNull();
    expect(verify(["8", "user", ...rest].join("."), 1, KEY)).toBeNull();
  });
  it("rejects expired, foreign-key and malformed tokens", () => {
    const token = sign(ana, 0, KEY)!;
    expect(verify(token, 15 * 24 * 60 * 60 * 1000, KEY)).toBeNull();
    expect(verify(token, 1, "other-key")).toBeNull();
    expect(verify("nonsense", 1, KEY)).toBeNull();
    expect(verify(undefined, 1, KEY)).toBeNull();
  });
  it("cannot sign without a secret", () => {
    expect(sign(ana, 0, "")).toBeNull();
  });
});
