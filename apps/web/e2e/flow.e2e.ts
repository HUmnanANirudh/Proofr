// End-to-end flow over HTTP against a RUNNING app (default http://localhost:3000, DB seeded):
//   pnpm --filter @proofr/web build && pnpm --filter @proofr/web exec next start
//   pnpm --filter @proofr/web e2e
import { describe, expect, it } from "vitest";
import {
  BoardSchema,
  DraftSchema,
  RankedPersonSchema,
  SendResultSchema,
  UserProfileSchema,
  wordCount,
  type Draft,
  type RankedPerson,
  type UserProfile,
} from "@proofr/shared";
import { z } from "zod";

import { BASE, signUp, withCookie } from "./auth";

const cookie = await signUp(); // a fresh account: its data starts empty and is private to this run
const TEST_RECIPIENT = process.env.TEST_RECIPIENT;
const j = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const call = (path: string, init?: RequestInit) =>
  fetch(`${BASE}/api${path}`, withCookie(cookie, init));

/** A minimal one-page PDF whose text layer is `lines` (offsets computed so the xref is valid). */
function pdf(lines: string[]): Uint8Array {
  const stream = `BT /F1 12 Tf 14 TL 50 750 Td ${lines.map((l) => `(${l}) Tj T*`).join(" ")} ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets = objs.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(out);
}

const rank = async (): Promise<RankedPerson[]> =>
  z.array(RankedPersonSchema).parse(await (await call("/match/match/rank", j("POST", {}))).json());

describe("cold-mailer end to end", () => {
  let top: RankedPerson[];
  let drafts: Draft[];
  const me: UserProfile = UserProfileSchema.parse({
    name: "Test Student",
    education: [{ school: "IIT Delhi" }],
    companies: [{ name: "Razorpay" }],
    skills: ["python"],
    sectors: ["Fintech"],
    city: "Bengaluru",
    hometown: "Delhi",
    targetRoles: ["backend engineer"],
  });

  it("all four services are healthy", async () => {
    for (const svc of ["profile", "match", "compose", "outreach"]) {
      const res = await call(`/${svc}/health`);
      expect(await res.json()).toEqual({ ok: true, service: `${svc}-svc` });
    }
  });

  it("reads a CV (PDF) and extracts an editable profile", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File(
        [
          pdf([
            "Asha Rao",
            "asha@example.com",
            "BTech, IIT Delhi 2016",
            "Product Manager at Razorpay",
            "Skills: Python, SQL",
          ]) as BlobPart,
        ],
        "cv.pdf",
        { type: "application/pdf" },
      ),
    );
    const parsed = await call("/profile/profile/parse", { method: "POST", body: form });
    expect(parsed.status).toBe(200);
    const { text } = z.object({ text: z.string() }).parse(await parsed.json());
    expect(text).toContain("IIT Delhi");

    const res = await call(
      "/profile/profile/extract",
      j("POST", {
        text,
        answers: {
          hometown: "Delhi",
          interests: [],
          targetRoles: ["backend engineer"],
          sectors: ["Fintech"],
        },
      }),
    );
    const profile = UserProfileSchema.parse(await res.json());
    expect(profile.education.map((e) => e.school.toLowerCase()).join()).toContain("iit delhi");
    expect(profile.sectors).toEqual(["Fintech"]);
  });

  it("rejects a non-PDF and a missing file", async () => {
    const form = new FormData();
    form.append("file", new File(["not a pdf"], "x.pdf", { type: "application/pdf" }));
    expect((await call("/profile/profile/parse", { method: "POST", body: form })).status).toBe(422);
    expect(
      (await call("/profile/profile/parse", { method: "POST", body: new FormData() })).status,
    ).toBe(400);
  });

  it("saves the profile and ranks people with reasons", async () => {
    expect((await call("/profile/profile", j("PUT", me))).status).toBe(200);
    expect(UserProfileSchema.parse(await (await call("/profile/profile")).json()).name).toBe(
      "Test Student",
    );

    top = await rank();
    expect(top.length).toBeGreaterThan(50);
    expect(top.map((p) => p.score)).toEqual([...top.map((p) => p.score)].sort((a, b) => b - a));
    expect(top[0]!.reasons.length).toBeGreaterThan(0);
  });

  it("ranking changes when the profile changes", async () => {
    const before = top
      .slice(0, 10)
      .map((p) => `${p.id}:${p.score}`)
      .join();
    const other = UserProfileSchema.parse({ name: "Other", sectors: ["Healthcare"], city: "Pune" });
    await call("/profile/profile", j("PUT", other));
    const after = (await rank())
      .slice(0, 10)
      .map((p) => `${p.id}:${p.score}`)
      .join();
    expect(after).not.toBe(before);
    await call("/profile/profile", j("PUT", me)); // restore
    top = await rank();
  });

  it("filters by hiring", async () => {
    const res = z
      .array(RankedPersonSchema)
      .parse(
        await (
          await call("/match/match/rank", j("POST", { filters: { hiringOnly: true } }))
        ).json(),
      );
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((p) => p.company.isHiring)).toBe(true);
  });

  it("writes distinct 80-120 word drafts for 3 people", async () => {
    const ids = top.slice(0, 3).map((p) => p.id);
    const res = await call("/compose/compose/batch", j("POST", { personIds: ids }));
    expect(res.status).toBe(200);
    drafts = z.array(DraftSchema).parse(await res.json());
    expect(drafts).toHaveLength(3);
    for (const d of drafts) {
      expect(wordCount(d.body)).toBeGreaterThanOrEqual(80);
      expect(wordCount(d.body)).toBeLessThanOrEqual(120);
    }
    expect(new Set(drafts.map((d) => d.body)).size).toBe(3);
    const firstNames = top.slice(0, 3).map((p) => p.name.split(" ")[0]!);
    drafts.forEach((d, i) => expect(d.body).toContain(`Hi ${firstNames[i]}`));
  });

  it("edits and regenerates a draft", async () => {
    const d = drafts[0]!;
    const edited = DraftSchema.parse(
      await (
        await call(
          `/compose/drafts/${d.id}`,
          j("PUT", { subject: "Edited subject", body: "Edited body" }),
        )
      ).json(),
    );
    expect(edited).toMatchObject({ subject: "Edited subject", edited: true });
    const fresh = DraftSchema.parse(
      await (
        await call("/compose/compose/draft", j("POST", { personId: d.personId, tone: "brief" }))
      ).json(),
    );
    expect(fresh.tone).toBe("brief");
    expect(fresh.edited).toBe(false);
    expect(fresh.id).toBe(d.id);
    drafts[0] = fresh;
  });

  it("rejects bad compose requests", async () => {
    expect((await call("/compose/compose/draft", j("POST", { personId: "x" }))).status).toBe(400);
    expect((await call("/compose/compose/draft", j("POST", { personId: 999999 }))).status).toBe(
      404,
    );
  });

  it("sends only to TEST_RECIPIENT in SAFE_MODE (or refuses if it is unset)", async () => {
    const res = await call("/outreach/outreach/send", j("POST", { draftId: drafts[0]!.id }));
    if (!TEST_RECIPIENT) {
      expect(res.status).toBe(400);
      expect(JSON.stringify(await res.json())).toContain("TEST_RECIPIENT");
      return;
    }
    expect(res.status).toBe(200);
    const sent = SendResultSchema.parse(await res.json());
    expect(sent.safeMode).toBe(true);
    expect(sent.deliveredTo).toBe(TEST_RECIPIENT);
  });

  it("tracks outreach: board, status change, note and follow-up", async () => {
    const board = BoardSchema.parse(await (await call("/outreach/outreach/board")).json());
    const all = Object.values(board).flat();
    for (const d of drafts) expect(all.some((c) => c.personId === d.personId)).toBe(true);
    if (TEST_RECIPIENT)
      expect(board.sent?.some((c) => c.personId === drafts[0]!.personId)).toBe(true);

    const pid = drafts[1]!.personId;
    const patched = await call(
      `/outreach/outreach/${pid}`,
      j("PATCH", {
        status: "replied",
        note: "Replied quickly",
        followUpAt: "2020-01-01T00:00:00.000Z",
      }),
    );
    expect(patched.status).toBe(200);
    const after = BoardSchema.parse(await (await call("/outreach/outreach/board")).json());
    const card = after.replied?.find((c) => c.personId === pid);
    expect(card).toMatchObject({ note: "Replied quickly" });
    expect(card?.followUpAt?.startsWith("2020-01-01")).toBe(true);

    expect((await call(`/outreach/outreach/${pid}`, j("PATCH", { status: "bogus" }))).status).toBe(
      400,
    );
  });

  it("serves every screen with data and the safe-mode banner", async () => {
    for (const path of ["/onboarding", "/people", "/review", "/tracker"]) {
      const res = await fetch(`${BASE}${path}`, withCookie(cookie));
      expect(res.status).toBe(200);
      expect(await res.text()).toContain("Safe mode");
    }
  });
});
