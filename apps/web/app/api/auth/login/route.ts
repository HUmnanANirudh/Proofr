import { authenticate } from "@proofr/db";
import { cookies } from "next/headers";
import { CredentialsSchema, tooManyAttempts } from "@/lib/auth/credentials";
import { COOKIE, cookieOptions, sign } from "@/lib/auth/session";

export async function POST(req: Request) {
  const input = CredentialsSchema.safeParse(await req.json().catch(() => null));
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (tooManyAttempts(`login:${ip}:${input.success ? input.data.email : ""}`))
    return Response.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
  const account = input.success ? await authenticate(input.data.email, input.data.password) : null;
  if (!account) return Response.json({ error: "Wrong email or password." }, { status: 401 });
  const token = sign(account);
  if (!token)
    return Response.json({ error: "Set SESSION_SECRET to enable accounts." }, { status: 500 });
  (await cookies()).set(COOKIE, token, cookieOptions);
  return Response.json({ ok: true, role: account.role });
}
