import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "session";
const TTL_MS = 14 * 24 * 60 * 60 * 1000;

export type Session = { id: number; email: string; role: "user" | "admin" };

/** In production the secret must be set: without it no session can be created or accepted. */
const secret = () =>
  process.env.SESSION_SECRET || (process.env.NODE_ENV === "production" ? undefined : "dev-secret");

const mac = (value: string, key: string) => createHmac("sha256", key).update(value).digest("hex");
const same = (a: string, b: string) => {
  const [x, y] = [
    createHmac("sha256", "cmp").update(a).digest(),
    createHmac("sha256", "cmp").update(b).digest(),
  ];
  return timingSafeEqual(x, y);
};

/** `<id>.<role>.<expiry>.<email, url-encoded>.<hmac>`: signed, expiring, nothing secret inside. */
export function sign(s: Session, now = Date.now(), key = secret()): string | null {
  if (!key) return null;
  const payload = [
    s.id,
    s.role,
    now + TTL_MS,
    encodeURIComponent(s.email).replaceAll(".", "%2E"),
  ].join(".");
  return `${payload}.${mac(payload, key)}`;
}

export function verify(
  token: string | undefined,
  now = Date.now(),
  key = secret(),
): Session | null {
  if (!token || !key) return null;
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [id, role, exp, email, sig] = parts as [string, string, string, string, string];
  if (!same(sig, mac([id, role, exp, email].join("."), key))) return null;
  if (Number(exp) < now || (role !== "user" && role !== "admin")) return null;
  return { id: Number(id), email: decodeURIComponent(email), role };
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
  path: "/",
  maxAge: TTL_MS / 1000,
};
