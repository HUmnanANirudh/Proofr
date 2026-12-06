import { describe, expect, it } from "vitest";
import { HealthSchema, isServiceName } from "./index";

describe("shared contracts", () => {
  it("validates health payloads", () => {
    expect(HealthSchema.safeParse({ ok: true, service: "x" }).success).toBe(true);
    expect(HealthSchema.safeParse({ ok: false, service: "x" }).success).toBe(false);
  });
  it("recognises service names", () => {
    expect(isServiceName("match")).toBe(true);
    expect(isServiceName("nope")).toBe(false);
  });
});
