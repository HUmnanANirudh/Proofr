# Progress

_The AI tool updates this file after every stage. Newest notes at the top of the log._

**Now:** S0–S7, S9–S16 built · **Next:** S8 deploy (needs you), then the demo video · **Live URL:** — · **Repo:** —

## Stages

- [x] S0 Monorepo scaffold
- [x] S1 Data layer
- [x] S2 Startup database
- [x] S3 Email finder + report
- [x] S4 profile-svc + onboarding
- [x] S5 match-svc + people + drawer
- [x] S6 compose-svc + review queue
- [x] S7 outreach-svc + tracker
- [ ] S8 Deploy
- [x] S11 Python scraper-svc (replaces S3 if S3 isn't done)
- [x] S12 Mail editor + templates + deliverability check
- [x] S13 Scheduler + dispatcher
- [x] S14 Resume library
- [x] S15 Admin panel
- [x] S16 Database explorer + lists
- [x] S9 UI polish (after building stops at 15:30)
- [x] S10 Methodology, video, README

**Build order:** top to bottom as listed. Building stops at 15:30 Mon; then S9 and S10.

## Manual tasks (only you can do these)

- [ ] Try Mapped (sign up if allowed from India) and take screenshots for the doc
- [x] Create a Neon project (free), add a `dev` branch, and put the pooled `DATABASE_URL` in `.env`
- [x] `storage/` is in `.gitignore`; still set `STORAGE_DIR` in `.env`
- [ ] Get a free Groq key (or install Ollama) and put it in `.env`
- [x] Run `nc -vz gmail-smtp-in.l.google.com 25` to settle D-014 (port 25 open on 7 Dec; was blocked on 6 Dec)
- [ ] Curate companies.csv / founders.csv / ground_truth.csv
- [ ] Set `TEST_RECIPIENT` to your own email
- [ ] Record the demo video

## Log<!-- Format: ### S<N> — <date time> · built: … · skipped: … · risks: … · next: … -->

### S0 — 2026-12-06 · built: Turborepo/pnpm monorepo; Next.js 15 shell (sidebar, SAFE MODE banner, 4 placeholder pages); 4 Hono services with `/health`; `packages/shared` (zod health + service registry), `packages/config`; `/api/[svc]/[...path]` route for inprocess + remote; `.env.example`, `.gitignore`, CI (lint, typecheck, test) · skipped: `packages/db`, `packages/llm` and `tools/*` contents (later stages) · risks: shadcn is hand-set-up (Button only); remote mode verified only via `pnpm dev`, which runs all services · next: S1 data layer (needs `DATABASE_URL` from you)

### S1 — 2026-12-06 · built: `packages/db` (Drizzle schema for 6 tables, pgvector(384), migration `0000`, `createDb`, idempotent fake seed of 5 companies/8 people); Neon provisioned via `neon init`/`deploy` (`neon.ts`); `/api/auth` proxy for Neon Auth; root `.env` loaded by `next.config.ts` · skipped: no DB tests in CI (verified live: migrate, seed, pooled join query, vector ext); no login UI/middleware · risks: `@neon/auth` wants Next ≥16 (works on 15 in build + live sign-up/in/out); one smoke user left in Neon Auth; Supabase password was in old `.env`, rotate/delete that project · next: S2 startup database

### Off-plan (requested) — 2026-12-06 · built: Next 16 upgrade (D-023); DB connected via match-svc `GET /people`, `/people/:id` + zod contracts in `packages/shared`; frontend shells for all 5 screens (onboarding form, people table + filters + drawer, review queue/editor, tracker board) · skipped: CV parsing, ranking/scores/connections, drafting, sending, persisting tracker/drafts/profile (all local state or disabled buttons) · risks: UI untested in a real browser (only curl + build); fake seed data still in DB · next: S2 (real startup data), then S4–S7 to make the shells functional

### S2 (partial) — 2026-12-06 · built: `tools/data-pipeline` `ingest:yc` (writes `data/yc_india_raw.csv`, 154 rows) and `import:yc` (idempotent upsert, `source='yc-oss'`); 7 unit tests · skipped: founders (yc-oss has none), curated CSVs, embeddings, the other ~100-company curation · risks: People page still lists only the 8 fake people; companies with no people don't appear in the UI yet · next: founders.csv curation + import-curated, embed.ts

### Cleanup — 2026-12-06 · deleted the fake seed rows from Neon (DB now: 154 yc-oss companies, 0 people, so People/Review/Tracker show empty states until founders are imported). The fake seed script was deleted later.

### S2-S7 + e2e — 2026-12-06 · built: YC India companies (154) and founders (289) in Neon; bio-derived schools/employers; `packages/llm` (groq|ollama|template, 8 s timeout); profile-svc (PDF parse, extract with fallback, saved profile); scoring in `packages/shared` + `/match/rank`; compose-svc (LLM or template, 80-120 words, edit, regenerate, batch); outreach-svc (SAFE_MODE guard, Ethereal/Gmail, events, board); all five screens wired; email finder + report; Oxlint/Oxfmt (D-026); `docs/METHODOLOGY.md`; `apps/web/e2e/flow.e2e.ts` (12 tests, all passing against the built app) · skipped: S8 deploy (needs your Vercel account and env vars), S9 keyboard shortcuts and drag-and-drop (status menu used, cut line 1), demo video, non-YC startups and hand curation, ground-truth run · risks: 0 emails verified (port 25 blocked); only 76/289 founders have a known school and 43 an employer, so most scores come from sector/hiring/title; TEST_RECIPIENT unset so the real send path was only checked as a refusal (no Ethereal delivery tested); DB calls are 1-3 s (us-east-2) · next: set TEST_RECIPIENT and re-run the e2e, deploy, record the demo

### Polish + prune — 2026-12-06 · built: Neon moved to Singapore (D-027, ~95 ms round trip, e2e 99 s -> 19 s); 15 non-YC companies / 19 founders from Wikipedia (D-028); keyboard shortcuts (J/K/E/S) and drag-and-drop; humane redesign (D-030); shared `createService`/`serve`, `ui/` components, `lib/api.ts`; removed sidebar, 6 duplicate loading/error files, 4 duplicate health tests, fake seed, PROMPT.md, unused deps · skipped: Entrackr (its terms forbid automated collection, D-029); S8 deploy; demo video · risks: set Vercel functions region to Singapore when deploying; old us-east-2 Neon project still exists · next: deploy, record the demo

### S11 — 2026-12-07 · built: `services/scraper-svc` (Python 3.12, uv, ruff, pytest): robots.txt-first polite crawler, founder/email extraction, pattern inference, MX + RCPT-probe verifier with catch-all detection, FastAPI (`/jobs`, `/jobs/:id`, `/health`) and Typer CLI (`crawl`, `verify`, `ingest-yc`, `report`, `serve`); `scrape_jobs` + `scrape_results` staging tables (migration 0001, applied to Neon); 14 tests; D-031, D-032. Real run: 30 domains (`data/domains.txt`), 25 robots.txt read, 38 founders staged; SMTP verify: 11 valid, 15 catch-all, 0 invalid, 12 unknown; `data/email_report.md` regenerated · skipped: LLM cleanup of extracted names (optional); crawler only finds founders where company sites list them (21 of 30 domains yielded results); staging is not yet read by the admin panel (S15); stale `embedding` column still in schema (D-026) · risks: probing from a home IP can hurt its reputation, keep volumes low; `pnpm typecheck`/`test` now need `uv` installed · next: S12 mail editor

### S12 — 2026-12-07 · built: merge tags (`{{first_name}}`, `{{company}}`, `{{shared_fact}}`, `{{my_name}}`) with live preview; rule-based deliverability check (8 rules, score /100) in `packages/shared/mail.ts`; templates table (migration 0002) + `/templates` routes in compose-svc; template bar (use/save/duplicate/delete); 3 s autosave with flush on switching person; tags filled in for good on send; 3 new tests · skipped: TipTap and bold/link formatting (D-033); attachment rule has no input until S14; deliverability is advisory and doesn't block sending · risks: autosave keeps raw tags, so an unsent draft reloads with `{{tags}}`; the UI was checked over HTTP (templates API, review page renders) but not clicked through in a browser · next: S13 scheduler

### S13 — 2026-12-07 · built: slot planner in `packages/shared` (weekday filter, recipient-local window, daily cap, random 3-8 min gap, DST-safe; 8 tests); `send_jobs` + `sending_settings` (migration 0003); outreach-svc `/outreach/schedule` (create, list, cancel), `/outreach/settings`, `/outreach/dispatch` (CRON_SECRET, `FOR UPDATE SKIP LOCKED`, retries, reply stop rule) on the same `deliver()` path as manual sends (5 tests incl. SAFE_MODE); Schedule page (settings, queue, Send due now), Schedule this / Schedule all in Drafts, `pnpm dispatch:watch`; D-034 · skipped: exact-time picker in the UI (the API accepts `at`); resume path is stored but unused until S14; pg_cron (cut line 5) · risks: you must set `CRON_SECRET` and `TEST_RECIPIENT` in `.env` (dispatch fails closed without them); jobs stuck in `sending` after a crash are not reclaimed; live check used Ethereal with a throwaway recipient and the test rows were deleted · next: S14 resume library

### S14 — 2026-12-07 · built: `packages/storage` (put/get/list/delete over `STORAGE_DIR`, path-escape guard) and a resume library on top (several PDFs, labels, default, duplicate and non-PDF rejection, serialised index writes; 6 tests); profile-svc `/resumes` (list, upload, make default, delete) and the onboarding CV joins the library; `drafts.resume_id` (migration 0004) with a resume picker in the editor feeding the deliverability attachment check; the PDF is attached on manual and scheduled sends (copied into `send_jobs.resume_path`); Your resumes section on About you; 2 dispatch tests; D-035 · skipped: hosted share link (D-021, needs public file serving); drafts are still in Postgres, not local files (D-025 says local, unchanged since S6) · risks: `storage/` must exist on the machine that sends (local app only); deleting a resume that a queued job uses makes that job fail with a clear error; checked over HTTP, not clicked through in a browser · next: S15 admin panel

### S15 — 2026-12-07 · built: admin panel at `/admin` behind `proxy.ts` (HMAC-signed httpOnly 12 h cookie from `ADMIN_PASSWORD`, closed while unset): jobs panel that starts ingest/crawl/verify on the scraper through an admin-only proxy, polls every 2 s and shows "Scraper offline" when it is down; review queue (approve into `people`/`emails`, reject, source link on every row, rows with no matching company are skipped with a reason); database browser (search, paging, whitelisted inline edit, CSV export with formula quoting); stats (counts, % verified, status and provider tables); 4 unit tests (auth, CSV); verified live with a throwaway staging row (cleaned up) · skipped: row delete and bulk edit; Auth.js (D-018) · risks: the admin edits the real database, so keep `ADMIN_PASSWORD` strong; `ADMIN_PASSWORD` must be set in `.env` before the panel works · next: S16

### S16 — 2026-12-07 · built: `lists` and `list_members` (migration 0005); match-svc `/explore` (search, sector/stage/city/hiring filters, paging, facets) and `/lists` CRUD; Explore and Lists pages (add to a list, create lists, remove, delete, Draft emails for this list, capped at 20); explorer shows only the email status badge and addresses appear on a list; 2 unit tests; `apps/web/e2e/phase2.e2e.ts` (7 HTTP tests: explore, lists, templates, settings, dispatch 403, admin gate, screens) · skipped: sharing lists, list-level scheduling · risks: explore filters in memory (fine for hundreds of founders); `next build` warns that the storage package's dynamic file access widens file tracing, which matters only for a hosted deploy · next: deploy (S8)

### CI — 2026-12-07 · fixed: CI had no `uv` (scraper-svc checks exited 127) and my unanchored `storage/` ignore rule had kept `packages/storage` out of git; the workflow now installs uv and syncs the Python env, the ignore rule is `/storage/`

### Email verification run — 2026-12-07 · ran `pnpm --filter @coldmail/email-finder verify` with port 25 open (about 25 min, 2 s per probe per domain by design): 295/307 probed, 79 valid, 170 catch-all, 12 invalid, 46 unknown; `emails` table updated, `data/email_report.md` and the methodology now carry the measured numbers · skipped: ground-truth accuracy (needs published addresses) · risks: 55% catch-all means most addresses stay unconfirmed
