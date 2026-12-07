import { NextResponse } from "next/server";
import { z } from "zod";
import { pendingResults, review } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export const GET = async () => NextResponse.json(await pendingResults());

export async function POST(req: Request) {
  const body = z
    .object({
      ids: z.array(z.number().int()).min(1).max(500),
      action: z.enum(["approve", "reject"]),
    })
    .safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid request" }, { status: 400 });
  return NextResponse.json(await review(body.data.ids, body.data.action));
}
