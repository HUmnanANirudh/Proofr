import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verify } from "@/lib/auth/session";

const OPEN = ["/", "/login", "/signup"];

/** Everything needs a signed-in account except the landing, login, signup and their API; /admin needs the admin role. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (OPEN.includes(pathname) || pathname.startsWith("/api/auth/")) return NextResponse.next();
  const session = verify(req.cookies.get(COOKIE)?.value);
  const admin = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  if (session && (!admin || session.role === "admin")) return NextResponse.next();
  if (pathname.startsWith("/api/"))
    return NextResponse.json(
      { error: session ? "admin only" : "login required" },
      { status: session ? 403 : 401 },
    );
  return NextResponse.redirect(new URL(session ? "/onboarding" : "/login", req.url));
}

export const config = { matcher: ["/((?!_next/|favicon.ico|.*\\..*).*)"] };
