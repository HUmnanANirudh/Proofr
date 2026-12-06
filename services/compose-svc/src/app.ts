import {
  BatchRequestSchema,
  DraftRequestSchema,
  UpdateDraftSchema,
  type Health,
} from "@coldmail/shared";
import { Hono } from "hono";
import { composeDraft, listDrafts, updateDraft } from "./compose";

export const app = new Hono();

app.get("/health", (c) => c.json<Health>({ ok: true, service: "compose-svc" }));

app.post("/compose/draft", async (c) => {
  const body = DraftRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid request" }, 400);
  const draft = await composeDraft(body.data.personId, body.data.tone);
  return draft ? c.json(draft) : c.json({ error: "person not found" }, 404);
});

app.post("/compose/batch", async (c) => {
  const body = BatchRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid request" }, 400);
  const out = [];
  for (const id of body.data.personIds) {
    const d = await composeDraft(id, body.data.tone);
    if (d) out.push(d);
  }
  return c.json(out);
});

app.get("/drafts", async (c) => c.json(await listDrafts()));

app.put("/drafts/:id", async (c) => {
  const body = UpdateDraftSchema.safeParse(await c.req.json().catch(() => null));
  const id = Number(c.req.param("id"));
  if (!body.success || !Number.isInteger(id)) return c.json({ error: "invalid request" }, 400);
  const draft = await updateDraft(id, body.data.subject, body.data.body);
  return draft ? c.json(draft) : c.json({ error: "draft not found" }, 404);
});
