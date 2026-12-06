import { serve } from "@hono/node-server";
import { SERVICES, type ServiceName } from "./services";

/** Boot a service on its own port (remote mode). Kept off the main entry so the web bundle never loads node-server. */
export function run(
  name: ServiceName,
  app: { fetch: (req: Request) => Response | Promise<Response> },
) {
  const port = Number(process.env.PORT ?? SERVICES[name].port);
  serve({ fetch: app.fetch, port }, () => console.log(`${name}-svc listening on :${port}`));
}
