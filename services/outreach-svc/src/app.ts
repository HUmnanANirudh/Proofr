import {
  createService,
  PatchSchema,
  ScheduleRequestSchema,
  SendRequestSchema,
  SettingsSchema,
} from "@coldmail/shared";
import { board, patchCard, sendDraft } from "./outreach";
import {
  authorised,
  cancelJob,
  dispatch,
  getSettings,
  listJobs,
  saveSettings,
  schedule,
} from "./scheduler";

export const app = createService("outreach");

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

app.get("/outreach/settings", async (c) => c.json(await getSettings()));

app.put("/outreach/settings", async (c) => {
  const body = SettingsSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success)
    return c.json({ error: body.error.issues[0]?.message ?? "invalid settings" }, 400);
  return c.json(await saveSettings(body.data));
});

app.get("/outreach/schedule", async (c) => c.json(await listJobs()));

app.post("/outreach/schedule", async (c) => {
  const body = ScheduleRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid request" }, 400);
  try {
    return c.json(await schedule(body.data.draftIds, body.data.at));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.delete("/outreach/schedule/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "invalid request" }, 400);
  return (await cancelJob(id)) ? c.json({ ok: true }) : c.json({ error: "no queued job" }, 404);
});

app.post("/outreach/dispatch", async (c) => {
  if (!authorised(c.req.header("x-cron-secret"))) return c.json({ error: "forbidden" }, 403);
  return c.json(await dispatch());
});
