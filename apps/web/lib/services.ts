import { SERVICES, type ServiceName } from "@proofr/shared";
import { app as profile } from "@proofr/profile-svc";
import { app as match } from "@proofr/match-svc";
import { app as compose } from "@proofr/compose-svc";
import { app as outreach } from "@proofr/outreach-svc";

type Fetcher = { fetch: (req: Request) => Response | Promise<Response> };

const apps: Record<ServiceName, Fetcher> = { profile, match, compose, outreach };

/** Forward a request to a service on behalf of an account: in-process (same code, one deploy) or over HTTP (remote). */
export function forward(
  svc: ServiceName,
  path: string[],
  req: Request,
  userId?: number,
): Promise<Response> | Response {
  const url = new URL(req.url);
  const rest = `/${path.join("/")}${url.search}`;
  // Services trust `x-user-id`, so a browser-sent one is always dropped and only the verified session sets it.
  const headers = new Headers(req.headers);
  headers.delete("x-user-id");
  if (userId) headers.set("x-user-id", String(userId));
  if (process.env.SERVICES_MODE === "remote") {
    const base = process.env[SERVICES[svc].envUrl] ?? `http://localhost:${SERVICES[svc].port}`;
    return fetch(new Request(base + rest, new Request(req, { headers })));
  }
  return apps[svc].fetch(new Request(url.origin + rest, new Request(req, { headers })));
}
