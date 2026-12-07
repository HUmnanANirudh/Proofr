# Decision log

Format: **ID — title** · status · decision · why · alternative. New entries go at the bottom.
**OPEN** entries need your call. Until then, the AI tool uses the default.

## Decided

**D-001 — Web framework** · DECIDED
Next.js 15 (App Router) + TypeScript strict + Tailwind + shadcn/ui.
Why: fast to a polished UI, deploys free on Vercel. Alt: Vite + React (no SSR, more glue).

**D-002 — Microservices with a single-deploy fallback** · DECIDED
Four ervices (profile, match, compose, outreach) in a Turborepo, each exporting its
`app`. `SERVICES_MODE=inprocess` mounts them in Next.js route handlers; `remote` runs them separately.
Why: real service boundaries and contracts without four deploys putting the demo at risk.
Alt: services as separate Next.js apps (heavier), or a plain monolith (weaker architecture story).

**D-003 — Contracts** · DECIDED
zod schemas in `packages/shared`, used for validation on both sides. Why: one source of truth.

**D-004 — Database** · DECIDED
**Neon Postgres**, free tier, + Drizzle ORM (`@neondatabase/serverless` driver).
Why: free, serverless, branching for a safe dev/prod split. (Changed from Supabase on Mon 7 Dec, see D-025.)
Alt: Neon (also fine) or SQLite/Turso.

**D-005 — Ranking is deterministic, not LLM** · DECIDED
Weighted signals with reason labels (weights in ARCHITECTURE.md). Why: explainable, fast, free,
testable. The LLM is used only for extraction and writing.

**D-006 — Embeddings** · SUPERSEDED by D-026.

**D-007 — No auth** · DECIDED
Single-user demo. Why: the reviewers won't use the product, and auth adds no value to the evaluation.

**D-008 — SAFE_MODE** · DECIDED
On by default. The recipient is forced to `TEST_RECIPIENT`, there's a UI banner, and a test covers it.
Why: the brief forbids emailing real founders.

**D-009 — No open-tracking pixels** · DECIDED
Why: they hurt deliverability and privacy, and the brief only asks for simple tracking. Statuses are manual.

**D-010 — Email verifier runs locally, not on Vercel** · DECIDED
Why: SMTP probing needs outbound port 25, which serverless hosts block.

**D-011 — No LinkedIn scraping** · DECIDED
Store LinkedIn URLs only as links. Founder facts come from YC pages, company sites, personal
sites and press, each with a `source_url`.

## Open (default in brackets)

**D-012 — Default LLM provider** · OPEN [Groq free tier, Llama 3.3 70B; Ollama + template as fallbacks]
Question: does "no API keys needed" allow a free Groq key kept in env vars? If you want zero keys,
set `LLM_PROVIDER=ollama` and show it running on Ollama in the demo.

**D-013 — Mail transport for the test send** · OPEN [Ethereal by default, Gmail app password to yourself for the demo video]

**D-014 — Where SMTP probing runs** · OPEN [your laptop, if port 25 is open; otherwise a small VPS]
Test first: `nc -vz gmail-smtp-in.l.google.com 25`. Many Indian ISPs block it.
If blocked, either rent a VPS that allows port 25, or verify with Hunter's free 50 credits
and document that honestly.

**D-015 — Size of the curated database** · OPEN [100 startups / about 150 founders; never fewer than 50]

**D-016 — Startup selection criteria** · OPEN [India HQ, active, Seed–Series C, 10–500 people, hiring or recently funded, sectors you care about]

**D-017 — Deploy services separately for the demo?** · OPEN [No: inprocess on one Vercel project; describe remote mode in the doc]

## Phase 2 (Mon 7 Dec)

**D-007 — No auth** · SUPERSEDED by D-018.

**D-018 — Users and admin without full auth** · DECIDED
`user_id` on every user-owned table, defaulting to a seeded demo user. Admin gated by `ADMIN_PASSWORD`
→ signed httpOnly cookie. Why: per-user data and an admin role without auth risk on deadline day.
Auth.js (or Clerk) drops in later. Alt: real auth now (about 1h plus edge cases).

**D-019 — Editor format** · DECIDED
Plain text first, light formatting via TipTap, sent as multipart text + HTML. Why: heavy HTML hurts
deliverability and cold emails should read like a person wrote them.

**D-020 — Scheduler trigger** · DECIDED
**Local worker** (`pnpm dispatch:watch`) calls `/api/outreach/dispatch` every 30 s, protected by `CRON_SECRET`.
(Revised Mon 7 Dec: Neon's free compute sleeps when idle and has no pg_net, so in-database cron isn't an option.)
Jobs are claimed with `FOR UPDATE SKIP LOCKED`. Why: Vercel's free cron is too coarse for minute-level
sends, and the app runs locally anyway (D-025). Fallback: a "Send due now" button. Hosted later: a GitHub
Actions or external cron hitting the same endpoint.

**D-021 — Resume delivery** · DECIDED
Attach the PDF by default (files live locally, so a link to localhost would be useless to a recipient).
The deliverability check warns about the attachment. A hosted share link becomes the default once the
app is deployed with public file serving. Trade-off: attachments on first contact raise spam risk.

**D-022 — Scraper language and placement** · DECIDED
Python service (FastAPI + Typer CLI) in `services/scraper-svc`, run locally. It replaces the Node
email-finder CLI from S3. Why: Python's scraping/DNS libraries are mature, it needs port 25 anyway,
and it shows a polyglot service boundary. Results go to staging tables for admin approval.

**D-023 — Scraper scope** · DECIDED
Only companies' own sites + the yc-oss dataset. robots.txt respected, 1 req/s per domain, an identifying
User-Agent. No LinkedIn, no Google results pages, no GitHub commit emails. Why: the brief's
"respect the terms" rule, and privacy.

**D-024 — Deliverability defaults** · DECIDED (see D-034) [Tue–Thu, 09:30–11:30 recipient time, cap 20/day (10 while warming up), 3–8 min random gap]

**D-025 — Database and file storage** · DECIDED (Mon 7 Dec)
Neon Postgres for structured data (companies, people, emails, users, templates, send_jobs, settings,
lists, scrape tables, outreach events). **Resumes and drafts are stored locally** under `STORAGE_DIR`
(default `./storage`, gitignored) through a small storage adapter in `packages/storage`:
`storage/resumes/<userId>/<resumeId>.pdf` + `index.json`, and `storage/drafts/<userId>/<draftId>.json`.
Why: the user's documents stay on their machine, no file-storage service or cost, simple to inspect.
Consequences: (1) the full app runs locally for the demo, because Vercel's disk is temporary;
(2) scheduling **copies the subject, body and resume path into `send_jobs`**, so sending never depends on
a draft file that may have changed; (3) the adapter has one interface (`put/get/list/delete`), so S3/R2
can replace it later without touching callers.

**D-026 — No embeddings; keyword and tag matching** · DECIDED (Mon 7 Dec)
Each company gets normalised `tags[]` (from yc-oss industries/tags plus manual curation). Sector and
skills matching = overlap between the user's interests/skills and the company's tags + one-liner keywords,
through a small synonym map in `packages/shared` (e.g. payments/lending/UPI → fintech; LLM/ML/AI → ai).
Why: with about 100 curated companies, exact tags are as accurate, fully explainable ("Fintech, which you
picked"), instant and need no model or vector extension. Revisit if the database grows to thousands of
companies with messy descriptions.

**D-031 — Scraper confidence scale and port-25 status** · DECIDED (Mon 7 Dec)
`services/scraper-svc` scores valid 90, catch-all + known pattern 70, catch-all + guessed 45, unknown 20
(DATA_AND_EMAILS.md §2). A 4xx reply or unreachable port 25 never counts as invalid. Port 25 was open on
7 Dec (`nc` succeeded; it was blocked on 6 Dec), so D-014 resolves to "your laptop, when open". Why: the
scale is the documented one, and a greylisted probe proves nothing. The Node `tools/email-finder` stays as a
no-SMTP fallback until S15 reads staging.

**D-032 — Robots.txt handling in the crawler** · DECIDED (Mon 7 Dec)
robots.txt is fetched before any page. 4xx = no rules (allowed); 5xx or unreachable = skip the site (RFC 9309);
each disallowed path is logged. Why: the brief's "respect the terms" rule, and a skipped site costs nothing.


**D-033 — S12 editor is a plain textarea, templates carry a demo user_id** · DECIDED (Mon 7 Dec)
TipTap is skipped (Phase 2 cut line 4): a textarea with merge tags, live preview and the deliverability check
keeps the email plain text, as D-019 prefers. Autosave stores the text as typed (tags unfilled); tags are filled in
for good when the draft is sent. `templates.user_id` defaults to 1, the demo user (D-018), with no `users` table yet.


**D-034 — Scheduler: one send path, fail-closed dispatcher** · DECIDED (Mon 7 Dec)
Manual and scheduled sends both go through `deliver()` in outreach-svc, so SAFE_MODE applies to both and a test
covers the dispatcher. `POST /outreach/dispatch` needs the `x-cron-secret` header and refuses everything when
`CRON_SECRET` is unset. The "Send due now" button posts to `/api/dispatch`, which adds the secret on the server.
Slots follow the D-024 defaults (now DECIDED as the starting settings, editable on the Schedule page): Tue-Thu,
09:30-11:30 in the chosen timezone, 20 a day, 3-8 minutes apart. Retries: 3 attempts, 5 min x attempt backoff.
A `replied` status cancels that person's queued jobs, both on the status change and at dispatch time.


**D-035 — Resume library details** · DECIDED (Mon 7 Dec)
Resumes live in `packages/storage` (`storage/resumes/<userId>/<id>.pdf` + `index.json`, label, default flag, sha256);
profile-svc serves `/resumes`, and the CV read at onboarding is added too (a repeat upload of the same file is ignored).
A draft's `resume_id` is null (the default), `"none"` or a resume id. Scheduling copies the file key into
`send_jobs.resume_path` (D-025); a missing file fails the send visibly rather than sending without it. The PDF is
attached as `Resume.pdf` (D-021). PLAN.md's "signed link" is replaced by this, since files are local.


**D-036 — Admin data operations live in the web app; explorer and lists in match-svc** · DECIDED (Mon 7 Dec)
The admin panel's queries (stats, review approve/reject, table browser, CSV) are server-only code in `apps/web/lib/admin`
using `packages/db`, behind a `proxy.ts` cookie gate (HMAC-signed, 12 h, fails closed with no `ADMIN_PASSWORD`). Inline edits
are limited to a column whitelist, and CSV cells that start with `= + - @` are quoted. Approving a founder needs a company with
the same domain; otherwise the row is skipped with a reason. The user-side explorer and lists are in match-svc, which already
owns the people read model; explore filters in memory because the pool is a few hundred rows (revisit past a few thousand).
