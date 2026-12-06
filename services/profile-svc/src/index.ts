import { serve } from "@hono/node-server";
import { SERVICES } from "@coldmail/shared";
import { app } from "./app";

const port = Number(process.env.PORT ?? SERVICES.profile.port);
serve({ fetch: app.fetch, port }, () => console.log(`profile-svc listening on :${port}`));
