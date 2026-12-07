import {
  createService,
  BatchRequestSchema,
  DraftRequestSchema,
  UpdateDraftSchema,
  NewTemplateSchema,
} from "@coldmail/shared";
import { composeDraft, listDrafts, updateDraft } from "./compose";
import { addTemplate, deleteTemplate, listTemplates } from "./templates";

export const app = createService("compose");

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
  const draft = await updateDraft(id, body.data.subject, body.data.body, body.data.resumeId);
  return draft ? c.json(draft) : c.json({ error: "draft not found" }, 404);
});

app.get("/templates", async (c) => c.json(await listTemplates()));

app.post("/templates", async (c) => {
  const body = NewTemplateSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid request" }, 400);
  return c.json(await addTemplate(body.data), 201);
});

app.delete("/templates/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "invalid request" }, 400);
  return (await deleteTemplate(id)) ? c.json({ ok: true }) : c.json({ error: "not found" }, 404);
});
