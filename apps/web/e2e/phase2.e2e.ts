// Phase 2 over HTTP against a RUNNING app. Creates and removes its own rows; sends nothing.
//   pnpm --filter @coldmail/web build && ADMIN_PASSWORD=x CRON_SECRET=y pnpm --filter @coldmail/web exec next start
//   pnpm --filter @coldmail/web e2e
import {
  ExploreResultSchema,
  ListDetailSchema,
  ListSchema,
  SettingsSchema,
  TemplateSchema,
} from "@coldmail/shared";
import { describe, expect, it } from "vitest";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const j = (method: string, body?: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method,
  headers: { "content-type": "application/json", ...headers },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const call = (path: string, init?: RequestInit) => fetch(`${BASE}/api${path}`, init);

describe("phase 2 over HTTP", () => {
  it("explores founders with filters and hides raw addresses", async () => {
    const all = ExploreResultSchema.parse(await (await call("/match/explore")).json());
    expect(all.total).toBeGreaterThan(0);
    expect(all.items.length).toBeLessThanOrEqual(30);
    expect(JSON.stringify(all.items)).not.toMatch(/"address"/);
    const sector = all.facets.sectors[0]!;
    const some = ExploreResultSchema.parse(
      await (await call(`/match/explore?sector=${encodeURIComponent(sector)}`)).json(),
    );
    expect(some.items.every((p) => p.company.sector === sector)).toBe(true);
    expect((await call("/match/explore?page=-1")).status).toBe(400);
  });

  it("creates a list, adds a founder, shows the address slot, and deletes it", async () => {
    const list = ListSchema.parse(
      await (await call("/match/lists", j("POST", { name: "e2e list" }))).json(),
    );
    const first = ExploreResultSchema.parse(await (await call("/match/explore")).json()).items[0]!;
    expect(
      (
        await call(
          `/match/lists/${list.id}/members`,
          j("POST", { personIds: [first.id, first.id] }),
        )
      ).status,
    ).toBe(200);
    const detail = ListDetailSchema.parse(await (await call(`/match/lists/${list.id}`)).json());
    expect(detail.members.map((m) => m.id)).toEqual([first.id]);
    expect((await call(`/match/lists/${list.id}`, j("DELETE"))).status).toBe(200);
    expect((await call(`/match/lists/${list.id}`)).status).toBe(404);
    expect((await call("/match/lists", j("POST", { name: " " }))).status).toBe(400);
  });

  it("saves and deletes a template", async () => {
    const t = TemplateSchema.parse(
      await (
        await call(
          "/compose/templates",
          j("POST", { name: "e2e", subject: "Hi {{company}}", body: "Hello {{first_name}}" }),
        )
      ).json(),
    );
    const all = (await (await call("/compose/templates")).json()) as { id: number }[];
    expect(all.some((x) => x.id === t.id)).toBe(true);
    expect((await call(`/compose/templates/${t.id}`, j("DELETE"))).status).toBe(200);
  });

  it("serves sending settings and refuses invalid ones", async () => {
    const s = SettingsSchema.parse(await (await call("/outreach/outreach/settings")).json());
    expect(s.days.length).toBeGreaterThan(0);
    expect(
      (
        await call(
          "/outreach/outreach/settings",
          j("PUT", { ...s, windowStart: "12:00", windowEnd: "09:00" }),
        )
      ).status,
    ).toBe(400);
  });

  it("refuses dispatch without the secret", async () => {
    expect((await call("/outreach/outreach/dispatch", j("POST"))).status).toBe(403);
    expect(
      (
        await call(
          "/outreach/outreach/dispatch",
          j("POST", undefined, { "x-cron-secret": "wrong" }),
        )
      ).status,
    ).toBe(403);
  });

  it("keeps the admin panel behind a login", async () => {
    expect((await call("/admin/review")).status).toBe(401);
    expect((await call("/admin/data/people")).status).toBe(401);
    const page = await fetch(`${BASE}/admin`, { redirect: "manual" });
    expect(page.status).toBe(307);
    expect(page.headers.get("location")).toContain("/admin/login");
    const wrong = await call("/admin/login", j("POST", { password: "definitely wrong" }));
    expect([401, 503]).toContain(wrong.status);
  });

  it("serves the new screens", async () => {
    for (const path of ["/explore", "/lists", "/schedule", "/admin/login"]) {
      expect((await fetch(`${BASE}${path}`)).status).toBe(200);
    }
  });
});
