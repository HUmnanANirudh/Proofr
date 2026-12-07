import { createAccount } from "@proofr/db";
import { cookies } from "next/headers";
import { CredentialsSchema, tooManyAttempts } from "@/lib/auth/credentials";
import { COOKIE, cookieOptions, sign } from "@/lib/auth/session";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (tooManyAttempts(`signup:${ip}`))
    return Response.json({ error: "Too many tries. Wait a few minutes." }, { status: 429 });
  const input = CredentialsSchema.safeParse(await req.json().catch(() => null));
  if (!input.success)
    return Response.json(
      { error: input.error.issues[0]?.message ?? "Invalid details" },
      { status: 400 },
    );
  const account = await createAccount(input.data.email, input.data.password);
  if (!account)
    return Response.json(
      { error: "That email already has an account. Log in instead." },
      { status: 409 },
    );
  const token = sign(account);
  if (!token)
    return Response.json({ error: "Set SESSION_SECRET to enable accounts." }, { status: 500 });
  (await cookies()).set(COOKIE, token, cookieOptions);
  return Response.json({ ok: true }, { status: 201 });
}
