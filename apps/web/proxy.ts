import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verify } from "@/lib/admin/auth";

/** Gate for everything admin: pages redirect to the login, API calls get a 401. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login" || pathname === "/api/admin/login") return NextResponse.next();
  if (verify(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/"))
    return NextResponse.json({ error: "admin login required" }, { status: 401 });
  return NextResponse.redirect(new URL("/admin/login", req.url));
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
