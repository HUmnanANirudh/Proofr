import { serve } from "@hono/node-server";
import { SERVICES } from "@coldmail/shared";
import { app } from "./app";

const port = Number(process.env.PORT ?? SERVICES.compose.port);
serve({ fetch: app.fetch, port }, () => console.log(`compose-svc listening on :${port}`));
