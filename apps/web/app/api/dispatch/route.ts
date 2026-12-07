import { forward } from "@/lib/services";

export const dynamic = "force-dynamic";

/** "Send due now": the browser has no CRON_SECRET, so the server adds it. SAFE_MODE still applies. */
export async function POST(req: Request) {
  const headers = new Headers({ "x-cron-secret": process.env.CRON_SECRET ?? "" });
  return forward(
    "outreach",
    ["outreach", "dispatch"],
    new Request(req.url, { method: "POST", headers }),
  );
}
