import { randomBytes } from "node:crypto";
import { resolveMx } from "node:dns/promises";
import { readFile, writeFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { companies, createDb, emails, people } from "@coldmail/db";
import { and, eq, isNotNull, like } from "drizzle-orm";
import { candidates } from "./patterns";
import { report, type Row } from "./report";
import { score, type Status } from "./score";
import { probe, providerFromMx, type ProbeResult } from "./smtp";

const THROTTLE_MS = 2000; // 1 probe per domain every 2 s
const MAX_PROBES = 3;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Domain = { mx?: string; provider: string; catchAll: boolean; last: number };
const domains = new Map<string, Domain>();

async function inspect(domain: string, smtp: boolean): Promise<Domain> {
  const hit = domains.get(domain);
  if (hit) return hit;
  const d: Domain = { provider: "none", catchAll: false, last: 0 };
  try {
    const mx = (await resolveMx(domain)).sort((a, b) => a.priority - b.priority)[0]?.exchange;
    if (mx) {
      d.mx = mx;
      d.provider = providerFromMx(mx);
    }
  } catch {
    /* no MX records */
  }
  if (d.mx && smtp) {
    d.catchAll = (await throttled(d, `${randomBytes(6).toString("hex")}@${domain}`)) === "accepted";
  }
  domains.set(domain, d);
  return d;
}

async function throttled(d: Domain, address: string): Promise<ProbeResult> {
  await sleep(Math.max(0, d.last + THROTTLE_MS - Date.now()));
  const r = await probe(d.mx!, address);
  d.last = Date.now();
  return r;
}

type Found = {
  address: string;
  pattern: string;
  status: Status;
  confidence: number;
  provider: string;
  smtp: boolean;
  method: string;
};

async function findBest(name: string, domain: string, smtp: boolean): Promise<Found | null> {
  const cands = candidates(name, domain);
  if (!cands.length) return null;
  const d = await inspect(domain, smtp);
  const top = cands[0]!;
  if (!d.mx)
    return {
      address: top.address,
      pattern: top.pattern,
      ...score("rejected", 0),
      provider: d.provider,
      smtp: false,
      method: "finder:no-mx",
    };
  if (!smtp)
    return {
      address: top.address,
      pattern: top.pattern,
      ...score("unknown", top.prior),
      provider: d.provider,
      smtp: false,
      method: "finder:pattern",
    };
  if (d.catchAll)
    return {
      address: top.address,
      pattern: top.pattern,
      ...score("catch_all", top.prior),
      provider: d.provider,
      smtp: true,
      method: "finder:catch-all",
    };

  let fallback: Found = {
    address: top.address,
    pattern: top.pattern,
    ...score("unknown", top.prior),
    provider: d.provider,
    smtp: true,
    method: "finder:smtp",
  };
  for (const c of cands.slice(0, MAX_PROBES)) {
    const r = await throttled(d, c.address);
    if (r === "accepted")
      return {
        address: c.address,
        pattern: c.pattern,
        ...score(r, c.prior),
        provider: d.provider,
        smtp: true,
        method: "finder:smtp",
      };
    if (r === "unknown" && fallback.status === "unknown")
      fallback = { ...fallback, address: c.address, pattern: c.pattern };
  }
  return fallback;
}

const args = process.argv.slice(2);
const gtPath = args[args.indexOf("--ground-truth") + 1];
const smtp =
  (await probe("gmail-smtp-in.l.google.com", "postmaster@gmail.com", 5000)) !== "unreachable";
console.log(`SMTP probing ${smtp ? "available" : "NOT available (port 25 blocked)"}`);

let truth: { total: number; correct: number } | undefined;
if (args.includes("--ground-truth") && gtPath) {
  const gt = parse(await readFile(gtPath), { columns: true }) as {
    name: string;
    domain: string;
    email: string;
  }[];
  truth = { total: gt.length, correct: 0 };
  for (const g of gt) {
    // The published address is hidden: the finder only sees name + domain.
    const f = await findBest(g.name, g.domain, smtp);
    if (f?.address.toLowerCase() === g.email.toLowerCase()) truth.correct++;
  }
  console.log(`ground truth: ${truth.correct}/${truth.total}`);
}

const { db, sql } = createDb(process.env.DATABASE_URL_UNPOOLED);
const rows = await db
  .select({ id: people.id, name: people.name, domain: companies.domain })
  .from(people)
  .innerJoin(companies, eq(people.companyId, companies.id))
  .where(isNotNull(companies.domain));

const out: Row[] = [];
for (const [i, p] of rows.entries()) {
  const f = await findBest(p.name, p.domain!, smtp);
  if (!f) continue;
  await db.delete(emails).where(and(eq(emails.personId, p.id), like(emails.method, "finder:%")));
  await db.insert(emails).values({
    personId: p.id,
    address: f.address,
    pattern: f.pattern,
    status: f.status,
    method: f.method,
    confidence: f.confidence,
    mxProvider: f.provider,
    checkedAt: new Date(),
  });
  out.push({ status: f.status, provider: f.provider, smtp: f.smtp });
  if ((i + 1) % 50 === 0) console.log(`${i + 1}/${rows.length}`);
}

const md = report(out, smtp, truth);
await writeFile(new URL("../../../data/email_report.md", import.meta.url), md);
console.log(md);
await sql.end();
