import { Hono } from "hono";
import type { Health } from "@coldmail/shared";

export const app = new Hono();

app.get("/health", (c) => c.json<Health>({ ok: true, service: "outreach-svc" }));
