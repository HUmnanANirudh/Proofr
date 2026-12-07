// Phase 2 over HTTP against a RUNNING app. Creates and removes its own rows; sends nothing.
//   pnpm --filter @proofr/web build && SESSION_SECRET=x CRON_SECRET=y INSECURE_COOKIES=true pnpm --filter @proofr/web exec next start
// Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD (an account made with create-admin) to also check the admin side.
//   pnpm --filter @proofr/web e2e
import {
  ExploreResultSchema,
  ListDetailSchema,
  ListSchema,
  SettingsSchema,
  TemplateSchema,
} from "@proofr/shared";
import { describe, expect, it } from "vitest";

import { BASE, logIn, signUp, withCookie } from "./auth";

const cookie = await signUp();
const j = (method: string, body?: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method,
  headers: { "content-type": "application/json", ...headers },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const call = (path: string, init?: RequestInit) =>
  fetch(`${BASE}/api${path}`, withCookie(cookie, init));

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

  it("keeps the app and the admin panel behind accounts", async () => {
    const anon = (path: string) => fetch(`${BASE}/api${path}`);
    expect((await anon("/match/people")).status).toBe(401);
    expect((await anon("/admin/review")).status).toBe(401);
    expect((await call("/admin/review")).status).toBe(403); // signed in, but not an admin
    const page = await fetch(`${BASE}/people`, { redirect: "manual" });
    expect(page.status).toBe(307);
    expect(page.headers.get("location")).toContain("/login");
    const wrong = await fetch(`${BASE}/api/auth/login`, {
      ...j("POST", { email: "nobody@example.com", password: "definitely wrong" }),
    });
    expect(wrong.status).toBe(401);
  });

  it("keeps one account's data away from another", async () => {
    const other = await signUp();
    const mine = await call("/match/lists", j("POST", { name: "mine only" }));
    expect(mine.status).toBe(201);
    const theirs = await fetch(`${BASE}/api/match/lists`, withCookie(other));
    expect(await theirs.json()).toEqual([]);
    const { id } = ListSchema.parse(await mine.json());
    expect((await call(`/match/lists/${id}`, j("DELETE"))).status).toBe(200);
  });

  const adminEmail = process.env.E2E_ADMIN_EMAIL;
  it.skipIf(!adminEmail)("lets the admin account into the admin panel", async () => {
    const admin = await logIn(adminEmail!, process.env.E2E_ADMIN_PASSWORD ?? "");
    expect(admin).not.toBeNull();
    expect((await fetch(`${BASE}/admin`, withCookie(admin!))).status).toBe(200);
  });

  it("serves the new screens", async () => {
    for (const path of ["/explore", "/lists", "/schedule"]) {
      expect((await fetch(`${BASE}${path}`, withCookie(cookie))).status).toBe(200);
    }
    for (const path of ["/", "/login", "/signup"]) {
      expect((await fetch(`${BASE}${path}`)).status).toBe(200);
    }
  });
});
