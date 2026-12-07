import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ path: string[] }> };

const OFFLINE = "Scraper offline. Run `uv run scraper serve` locally.";

/** Admin-only pass-through to the local Python scraper (SCRAPER_SVC_URL). */
async function handler(req: Request, { params }: Ctx) {
  const { path } = await params;
  const base = process.env.SCRAPER_SVC_URL ?? "http://localhost:4005";
  try {
    const res = await fetch(`${base}/${path.join("/")}`, {
      method: req.method,
      headers: { "content-type": "application/json" },
      body: req.method === "POST" ? await req.text() : undefined,
      signal: AbortSignal.timeout(10_000),
    });
    return new NextResponse(await res.text(), {
      status: res.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return NextResponse.json({ error: OFFLINE, offline: true }, { status: 502 });
  }
}

export { handler as GET, handler as POST };
