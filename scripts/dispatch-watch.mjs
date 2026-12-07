// Local worker (D-020): asks the app to send due emails every 30 s. SAFE_MODE still applies there.
const base = process.env.APP_URL ?? "http://localhost:3000";
const secret = process.env.CRON_SECRET;
if (!secret) {
  console.error("Set CRON_SECRET in .env first.");
  process.exit(1);
}

async function tick() {
  try {
    const res = await fetch(`${base}/api/outreach/outreach/dispatch`, {
      method: "POST",
      headers: { "x-cron-secret": secret },
    });
    const body = await res.json();
    if (!res.ok) console.error(new Date().toISOString(), res.status, body.error);
    else if (body.sent + body.failed + body.retried + body.cancelled > 0)
      console.log(new Date().toISOString(), JSON.stringify(body));
  } catch (e) {
    console.error(new Date().toISOString(), `app unreachable: ${e.message}`);
  }
}

console.log(`dispatching to ${base} every 30 s`);
await tick();
setInterval(tick, 30_000);
