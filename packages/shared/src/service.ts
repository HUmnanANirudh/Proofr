import { Hono } from "hono";
import type { Health } from "./health";
import type { ServiceName } from "./services";

/** A service app with its /health route; each service adds its own routes to it. */
export function createService(name: ServiceName) {
  const app = new Hono();
  app.get("/health", (c) => c.json<Health>({ ok: true, service: `${name}-svc` }));
  return app;
}
