import { NextResponse } from "next/server";
import { z } from "zod";
import { browse, exportCsv, isTable, updateCell } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ table: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { table } = await params;
  if (!isTable(table)) return NextResponse.json({ error: "unknown table" }, { status: 404 });
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  if (url.searchParams.get("format") === "csv")
    return new Response(await exportCsv(table, q), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${table}.csv"`,
      },
    });
  const page = Math.max(0, Number(url.searchParams.get("page")) || 0);
  return NextResponse.json(await browse(table, q, 50, page * 50));
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { table } = await params;
  if (!isTable(table)) return NextResponse.json({ error: "unknown table" }, { status: 404 });
  const body = z
    .object({ id: z.number().int(), column: z.string(), value: z.string().max(2000) })
    .safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid request" }, { status: 400 });
  try {
    return (await updateCell(table, body.data.id, body.data.column, body.data.value))
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: "row not found" }, { status: 404 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
