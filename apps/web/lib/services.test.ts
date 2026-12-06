import { afterEach, describe, expect, it } from "vitest";
import { forward } from "./services";

afterEach(() => {
  delete process.env.SERVICES_MODE;
});

describe("forward (inprocess)", () => {
  it.each(["profile", "match", "compose", "outreach"] as const)("%s /health is ok", async (svc) => {
    process.env.SERVICES_MODE = "inprocess";
    const res = await forward(svc, ["health"], new Request("http://x/api/" + svc + "/health"));
    expect(await res.json()).toEqual({ ok: true, service: `${svc}-svc` });
  });
});
