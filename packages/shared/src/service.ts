import { Hono, type Context } from "hono";
import type { z } from "zod";
import type { Health } from "./health";
import type { ServiceName } from "./services";

/** A service app with its /health route; each service adds its own routes to it. */
export function createService(name: ServiceName) {
  const app = new Hono();
  app.get("/health", (c) => c.json<Health>({ ok: true, service: `${name}-svc` }));
  return app;
}

/** Parse a JSON request body against a contract; a missing or malformed body is just a failed parse. */
export async function parseBody<S extends z.ZodTypeAny>(
  c: Context,
  schema: S,
  empty: unknown = null,
) {
  return schema.safeParse(await c.req.json().catch(() => empty)) as ReturnType<S["safeParse"]>;
}
