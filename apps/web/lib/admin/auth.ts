import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "admin_session";
const TTL_MS = 12 * 60 * 60 * 1000;

const mac = (value: string, secret: string) =>
  createHmac("sha256", secret).update(value).digest("hex");
const same = (a: string, b: string) => {
  const [x, y] = [
    createHmac("sha256", "cmp").update(a).digest(),
    createHmac("sha256", "cmp").update(b).digest(),
  ];
  return timingSafeEqual(x, y);
};

/** Admin is off until ADMIN_PASSWORD is set: nothing can log in without it (D-018). */
export const adminSecret = () => process.env.ADMIN_PASSWORD || undefined;

export const checkPassword = (given: string, secret = adminSecret()) =>
  !!secret && same(given, secret);

/** A signed, expiring token: `<expiry>.<hmac>`. Carries no user data. */
export function sign(secret: string, now = Date.now()): string {
  const exp = String(now + TTL_MS);
  return `${exp}.${mac(exp, secret)}`;
}

export function verify(
  token: string | undefined,
  secret = adminSecret(),
  now = Date.now(),
): boolean {
  if (!token || !secret) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < now) return false;
  return same(sig, mac(exp, secret));
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: TTL_MS / 1000,
};
