import {
  createService,
  ExploreQuerySchema,
  MembersSchema,
  NewListSchema,
  RankRequestSchema,
} from "@coldmail/shared";
import { explore } from "./explore";
import { addMembers, allLists, createList, deleteList, listDetail, removeMember } from "./lists";
import { getPerson, listPeople } from "./people";
import { rank } from "./rank";

export const app = createService("match");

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

app.get("/explore", async (c) => {
  const q = ExploreQuerySchema.safeParse(c.req.query());
  return q.success ? c.json(await explore(q.data)) : c.json({ error: "invalid query" }, 400);
});

const idOf = (v: string) => (Number.isInteger(Number(v)) ? Number(v) : null);

app.get("/lists", async (c) => c.json(await allLists()));

app.post("/lists", async (c) => {
  const body = NewListSchema.safeParse(await c.req.json().catch(() => null));
  return body.success
    ? c.json(await createList(body.data.name), 201)
    : c.json({ error: "give the list a name" }, 400);
});

app.get("/lists/:id", async (c) => {
  const id = idOf(c.req.param("id"));
  const detail = id === null ? null : await listDetail(id);
  return detail ? c.json(detail) : c.json({ error: "list not found" }, 404);
});

app.delete("/lists/:id", async (c) => {
  const id = idOf(c.req.param("id"));
  return id !== null && (await deleteList(id))
    ? c.json({ ok: true })
    : c.json({ error: "list not found" }, 404);
});

app.post("/lists/:id/members", async (c) => {
  const id = idOf(c.req.param("id"));
  const body = MembersSchema.safeParse(await c.req.json().catch(() => null));
  if (id === null || !body.success) return c.json({ error: "invalid request" }, 400);
  return (await addMembers(id, body.data.personIds))
    ? c.json({ ok: true })
    : c.json({ error: "list not found" }, 404);
});

app.delete("/lists/:id/members/:personId", async (c) => {
  const [id, personId] = [idOf(c.req.param("id")), idOf(c.req.param("personId"))];
  return id !== null && personId !== null && (await removeMember(id, personId))
    ? c.json({ ok: true })
    : c.json({ error: "not on this list" }, 404);
});
