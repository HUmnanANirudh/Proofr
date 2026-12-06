import { describe, expect, it } from "vitest";
import { HealthSchema } from "@coldmail/shared";
import { app } from "./app";

describe("outreach-svc", () => {
  it("GET /health returns ok", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(HealthSchema.parse(await res.json()).service).toBe("outreach-svc");
  });
});
