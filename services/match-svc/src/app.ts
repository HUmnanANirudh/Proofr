import { Hono } from "hono";
import { RankRequestSchema, type Health } from "@coldmail/shared";
import { getPerson, listPeople } from "./people";
import { rank } from "./rank";

export const app = new Hono();

app.get("/health", (c) => c.json<Health>({ ok: true, service: "match-svc" }));

app.get("/people", async (c) => c.json(await listPeople()));

app.get("/people/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const person = Number.isInteger(id) ? await getPerson(id) : null;
  return person ? c.json(person) : c.json({ error: "not found" }, 404);
});

app.post("/match/rank", async (c) => {
  const body = RankRequestSchema.safeParse(await c.req.json().catch(() => ({})));
  return body.success ? c.json(await rank(body.data)) : c.json({ error: "invalid request" }, 400);
});
