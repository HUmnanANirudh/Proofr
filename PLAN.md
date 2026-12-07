# Plan: stages S0–S10

Time boxes assume a start at Sun 12:30 IST. Each stage ends with a green
lint/typecheck/test run, a `PROGRESS.md` update, a commit and a push.

| Stage | What | Box | Target finish |
|---|---|---|---|
| S0 | Monorepo scaffold | 1h | Sun 13:30 |
| S1 | Data layer (schema, migrations, fake seed) | 1h | Sun 14:30 |
| S2 | Startup database (ingest + curation + seed) | 3.5h | Sun 18:00 |
| S3 | Email finder CLI + verification report | 2.5h | Sun 20:30 |
| S4 | profile-svc + onboarding screen | 2.5h | Sun 23:00 |
| S5 | match-svc + people list + profile drawer | 3h | Mon 02:00 |
| — | Sleep | | Mon 08:00 |
| S6 | compose-svc + review queue | 2.5h | Mon 10:30 |
| S7 | outreach-svc + safe send + tracker board | 2h | Mon 12:30 |
| S8 | Deploy + end-to-end smoke test | 1h | Mon 13:30 |
| S9 | UI polish | 1.5h | Mon 15:00 |
| S10 | Methodology doc, demo video, README, exports | 2h | Mon 17:00 |
| — | Buffer and submit | | Mon 18:00 |

S2 (manual curation) and S3/S4 (code) can overlap. Let the AI tool build S3/S4 while you curate.

---

## S0 — Monorepo scaffold
**Tasks**
- Turborepo + pnpm. Workspaces: `apps/web`, `services/*`, `packages/*`, `tools/*`.
- `apps/web`: Next.js 15 App Router, TypeScript strict, Tailwind, shadcn/ui, a layout with
  a sidebar nav (Background · People · Review · Tracker) and a SAFE MODE banner.
- Four Hono services, each with `GET /health`, its own port and an exported `app`.
- `packages/shared` (zod), `packages/config` (eslint/tsconfig).
- Web route `app/api/[svc]/[...path]/route.ts` that mounts services when `SERVICES_MODE=inprocess`.
- `.env.example`, `.gitignore` (including `.env*`), and a root `pnpm dev` that runs everything.
- GitHub Actions: lint + typecheck.

**Done when:** `pnpm dev` shows the web shell, and `/api/profile/health` etc. return ok in both modes.
**Commit:** `chore(S0): monorepo scaffold with web + 4 services`

## S1 — Data layer
**Tasks**
- `packages/db`: Drizzle schema exactly as in ARCHITECTURE.md, with pgvector enabled.
- Migrations against Supabase. `pnpm db:migrate` and `pnpm db:seed:fake` (5 companies, 8 people).
- A db client exported for services.

**Done when:** migrations apply cleanly and the fake seed is queryable.
**Commit:** `feat(S1): drizzle schema, migrations, fake seed`

## S2 — Startup database
**Tasks**
- `tools/data-pipeline/ingest-yc.ts`: download the yc-oss `companies/all.json`, filter to
  India + Active, write `data/yc_india_raw.csv`.
- Manual (you): choose about 100 startups using the criteria in DATA_AND_EMAILS.md, then fill
  `data/companies.csv` and `data/founders.csv` (education, past companies, `source_urls`).
  Add non-YC Indian startups from public portfolio pages and news.
- `import-curated.ts`: validate the CSVs with zod and upsert into the DB.
- `embed.ts`: all-MiniLM-L6-v2 through transformers.js, filling `companies.embedding`.

**Done when:** ≥ 80 companies and ≥ 120 founders in the DB, each with a source URL and an embedding.
**Commit:** `feat(S2): curated India startup database + embeddings`

## S3 — Email finder (local CLI)
**Tasks**
- `tools/email-finder`: for each founder, check the domain's MX and detect the provider
  (Google/M365/other), generate pattern candidates, do an SMTP `RCPT TO` probe (never `DATA`),
  probe a random address to detect catch-all, then score and write to `emails`.
- Throttle: 1 probe per domain every 2 s, max 3 candidates per person when the pattern is already known.
- `--ground-truth data/ground_truth.csv` mode that reports accuracy.
- Write `data/email_report.md`: % valid / catch-all / invalid / unknown, accuracy, by provider.

**Done when:** the report is generated on the real sample and the `emails` table is filled.
**Commit:** `feat(S3): email finder + verifier CLI with sample report`

## S4 — profile-svc + onboarding
**Tasks**
- `POST /profile/parse` (unpdf), `POST /profile/extract` (llm package → UserProfile with zod,
  plus a regex/keyword fallback), and `GET`/`PUT /profile`.
- `packages/llm`: a `complete()` / `json()` provider switch (groq | ollama | template), 8 s timeout.
- Onboarding UI: drop zone, 4 questions, and a "What we read" panel with editable chips per category.

**Done when:** uploading a real CV produces a correct, editable profile that is saved to the DB.
**Commit:** `feat(S4): CV upload, fact extraction, onboarding UI`

## S5 — match-svc + people + profile drawer
**Tasks**
- `POST /match/rank` with the weighted scoring and reason labels from ARCHITECTURE.md. `GET /people/:id`.
- People table: name, role, company, stage, Connection chips, score, email-status badge, and filters.
- Profile drawer: experience, education, bio, company card, sources, email + confidence.
- Unit tests for the scoring (same college, shared employer, no overlap).

**Done when:** the ranking changes visibly when the profile changes, and every row has a reason.
**Commit:** `feat(S5): ranking with reasons, people list, profile drawer`

## S6 — compose-svc + review queue
**Tasks**
- `POST /compose/draft`, `/compose/batch` and `PUT /drafts/:id`. The prompt uses only the shared
  facts, 80–120 words, one ask. Template fallback.
- Review UI: a queue on the left, an editor on the right (subject + body), the facts used
  shown as chips, a profile card, and Regenerate with a tone picker.

**Done when:** selecting 5 people gives 5 distinct, factual drafts that can be edited and saved.
**Commit:** `feat(S6): personalised drafts and review queue`

## S7 — outreach-svc + tracker
**Tasks**
- `POST /outreach/send` with Nodemailer. Ethereal by default (return `previewUrl`), Gmail
  app password optional. **Force `to = TEST_RECIPIENT` when SAFE_MODE is on.**
- Log an `outreach_events` row on every send and status change.
- Tracker board: Drafted / Sent / Replied / Meeting / Closed / No reply, drag or a menu to
  change status, notes, follow-up date, overdue badge.
- A test that asserts SAFE_MODE redirects the recipient.

**Done when:** a test email arrives in your own inbox (or the Ethereal preview), and the card moves to Sent.
**Commit:** `feat(S7): safe-mode sending and outreach tracker`

## S8 — Deploy
**Tasks**
- Vercel project for `apps/web` with `SERVICES_MODE=inprocess`, and env vars set in the Vercel dashboard.
- Production DB seeded. Run the whole flow on the live URL with a real CV.

**Done when:** the live URL completes CV → ranked list → draft → test send → tracker.
**Commit:** `chore(S8): production deploy`

## S9 — UI polish
Loading skeletons, empty states, error toasts, responsive layout, a consistent spacing scale,
a "how it works" stepper at the top, and keyboard shortcuts in the review queue (J/K, E, S).
**Commit:** `style(S9): UI polish`

## S10 — Submission
- `docs/METHODOLOGY.md`: approach, architecture, database sourcing, email method + measured
  results + cost per 1,000, trade-offs, what you'd do next (beyond Mapped).
- A 3–4 minute demo video. README with setup, architecture diagram, screenshots.
- `data/` exports: companies.csv, founders.csv (emails masked in the public repo), email_report.md.
**Commit:** `docs(S10): methodology, README, demo`

---

## Phase 2 — added Mon 08:30 (specs in PHASE2.md)

**Order today:** finish any unchecked S0–S8 → S11 → S12 → S13 → S14 → S15 → S16 → S9 → S10.
**Hard stop for building: 15:30.** Then S9 + S10 regardless of what's left.

| Stage | What | Box |
|---|---|---|
| S11 | Python scraper-svc: ingest, crawl, verify, staging tables (replaces S3) | 2h |
| S12 | Mail editor, templates, merge tags, deliverability check, autosaved drafts | 1.25h |
| S13 | Scheduler: settings, slot planner, send_jobs, dispatcher, pg_cron | 1.25h |
| S14 | Resume library (Supabase Storage, signed links) | 0.5h |
| S15 | Admin panel: password gate, jobs, review queue, DB browser | 1.25h |
| S16 | User database explorer + saved lists | 0.5h |

## S11 — Python scraper service
Build `services/scraper-svc` exactly as PHASE2.md §1, plus migrations for `scrape_jobs` and
`scrape_results`. Run it on the curated domains and regenerate `data/email_report.md`.
**Done when:** the CLI and API both run a crawl + verify on ≥ 20 real domains, results land in staging, robots.txt is respected (logged).
**Commit:** `feat(S11): python scraper + email verifier service`

## S12 — Mail editor
PHASE2.md §3. **Done when:** a draft can be edited with merge tags, previewed, scored, saved as a template, and survives a page reload.
**Commit:** `feat(S12): mail editor, templates, deliverability check`

## S13 — Scheduler
PHASE2.md §4. Unit tests for the slot planner (window, cap, gap, weekend skip) and a test that dispatch respects SAFE_MODE.
**Done when:** scheduling 5 drafts spreads them inside the window, and the dispatcher sends due ones to TEST_RECIPIENT.
**Commit:** `feat(S13): send scheduler with windows, caps and dispatcher`

## S14 — Resume library
PHASE2.md §5. **Done when:** two resumes are uploaded, one is default, and a sent test email contains a working signed link.
**Commit:** `feat(S14): resume library`

## S15 — Admin panel
PHASE2.md §2. **Done when:** an admin can start a crawl, watch progress, approve results into the main tables, and edit a row.
**Commit:** `feat(S15): admin panel with scraper jobs and review queue`

## S16 — Database explorer
PHASE2.md §6. **Done when:** a user can filter startups, add founders to a list and draft emails for that list.
**Commit:** `feat(S16): database explorer and lists`

## Phase 2 cut lines (apply before the core cut lines)
1. Drop S16 entirely; the people page already covers browsing.
2. S15: keep jobs + review queue, drop the DB browser (Supabase's table editor covers it in the demo).
3. S14: keep upload + signed link, drop multiple resumes.
4. S12: plain textarea instead of TipTap; keep merge tags + the deliverability check.
5. S13: drop pg_cron; demo with `dispatch:watch` + "Send due now".
Never cut: S11's verification report, SAFE_MODE, the deliverability check.

## Cut lines (apply in this order if behind)
1. Drop the drag-and-drop in the tracker; use a status dropdown.
2. Drop `/compose/batch`; draft one at a time.
3. Drop the embeddings; match sectors by keyword.
4. Drop `remote` mode; ship `inprocess` only (the boundaries remain in code).
5. Fewer companies (≥ 50). Never cut the email-verification report or SAFE_MODE.