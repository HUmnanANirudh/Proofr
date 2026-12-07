import { z } from "zod";
import { adminSecret, checkPassword, COOKIE, cookieOptions, sign } from "@/lib/admin/auth";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const secret = adminSecret();
  if (!secret)
    return NextResponse.json(
      { error: "Set ADMIN_PASSWORD in .env to use the admin panel." },
      { status: 503 },
    );
  const body = z.object({ password: z.string() }).safeParse(await req.json().catch(() => null));
  if (!body.success || !checkPassword(body.data.password, secret))
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, sign(secret), cookieOptions);
  return res;
}
