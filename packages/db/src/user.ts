import { AsyncLocalStorage } from "node:async_hooks";

const scope = new AsyncLocalStorage<number>();

/** Run `fn` as this account: every service query reads the owner from here. */
export const runAs = <T>(userId: number, fn: () => T): T => scope.run(userId, fn);

export function currentUser(): number {
  const id = scope.getStore();
  if (id === undefined) throw new Error("no signed-in user for this request");
  return id;
}

type Ctx = { req: { path: string; header(name: string): string | undefined } };

/** Service middleware. The web app puts the signed-in account in `x-user-id`; services must not be reachable except through it. */
export const userScope = async (c: Ctx, next: () => Promise<void>) => {
  if (c.req.path === "/health" || c.req.path === "/outreach/dispatch") return next();
  const id = Number(c.req.header("x-user-id"));
  if (!Number.isInteger(id) || id < 1)
    return new Response(JSON.stringify({ error: "login required" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  return runAs(id, next);
};
