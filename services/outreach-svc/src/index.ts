import { serve } from "@hono/node-server";
import { SERVICES } from "@coldmail/shared";
import { app } from "./app";

const port = Number(process.env.PORT ?? SERVICES.outreach.port);
serve({ fetch: app.fetch, port }, () => console.log(`outreach-svc listening on :${port}`));
