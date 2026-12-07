export const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";

const cookieOf = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");

/** Signs up a fresh account (each run gets its own private data) and returns its session cookie. */
export async function signUp(): Promise<string> {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const res = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: "e2e-password-1" }),
  });
  if (res.status !== 201) throw new Error(`signup failed: ${res.status}`);
  return cookieOf(res);
}

/** Logs in an existing account, or returns null when it is not possible. */
export async function logIn(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return res.ok ? cookieOf(res) : null;
}

export const withCookie = (cookie: string, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { ...(init.headers as Record<string, string>), cookie },
});
