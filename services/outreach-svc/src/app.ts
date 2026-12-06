import { PatchSchema, SendRequestSchema, type Health } from "@coldmail/shared";
import { Hono } from "hono";
import { board, patchCard, sendDraft } from "./outreach";

export const app = new Hono();

app.get("/health", (c) => c.json<Health>({ ok: true, service: "outreach-svc" }));

app.post("/outreach/send", async (c) => {
  const body = SendRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid request" }, 400);
  try {
    const result = await sendDraft(body.data.draftId);
    return result ? c.json(result) : c.json({ error: "draft not found" }, 404);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.get("/outreach/board", async (c) => c.json(await board()));

app.patch("/outreach/:personId", async (c) => {
  const body = PatchSchema.safeParse(await c.req.json().catch(() => null));
  const personId = Number(c.req.param("personId"));
  if (!body.success || !Number.isInteger(personId))
    return c.json({ error: "invalid request" }, 400);
  const updated = await patchCard(personId, body.data);
  return updated ? c.json(updated) : c.json({ error: "person not found" }, 404);
});
