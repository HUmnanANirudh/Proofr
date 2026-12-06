import { isServiceName } from "@coldmail/shared";
import { forward } from "@/lib/services";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ svc: string; path: string[] }> };

async function handler(req: Request, { params }: Ctx) {
  const { svc, path } = await params;
  if (!isServiceName(svc)) return Response.json({ error: "unknown service" }, { status: 404 });
  try {
    return await forward(svc, path, req);
  } catch {
    return Response.json({ error: `${svc} service unreachable` }, { status: 502 });
  }
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
