# Architecture

A pnpm + Turborepo monorepo. The web app is Next.js 16; each backend service is a small Hono app that exports its `app`, so it runs either **in-process** inside Next route handlers (`SERVICES_MODE=inprocess`, one deploy) or **remote** on its own port (`SERVICES_MODE=remote`). Services never import each other: they share only `packages/*` and talk over HTTP through the zod contracts in `packages/shared`. The one exception to TypeScript is `scraper-svc`, a Python service that runs locally and writes only to staging tables.

```
apps/web/                  Next.js UI, /admin, /api/<svc> proxy, /api/dispatch, proxy.ts (admin gate)
services/
  profile-svc   :4001      CV parse, fact extraction, profile, resumes
  match-svc     :4002      ranking, people, explore, lists
  compose-svc   :4003      drafts (deterministic templates), templates
  outreach-svc  :4004      SAFE_MODE send, scheduler + dispatcher, tracker
  scraper-svc   :4005      Python: crawl + verify, staging only (local, needs port 25)
packages/
  shared    zod contracts, ranking score, deliverability rules, slot planner, service helpers
  db        Drizzle schema, migrations, lazy getDb()
  storage   local file storage (STORAGE_DIR) and the resume library
  config    tsconfig base
tools/      data-pipeline (YC + Wikipedia ingest and import), dispatch-watch (sends due emails every 30 s)
data/       CSVs the pipeline reads and writes
docs/       this file, DECISIONS.md, METHODOLOGY.md
```

## Flow

```
CV PDF → profile-svc → user_profile ─┐
companies + people ──────────────────┼→ match-svc (rank, explore, lists) → compose-svc (drafts)
                                     │        → outreach-svc (send now, or schedule → dispatcher)
scraper-svc → scrape_results (staging) → /admin review → people + emails
```

## Accounts and access

Email and password accounts live in the `accounts` table (`role` is `user` or `admin`; passwords are scrypt hashes). Logging in sets a signed, expiring `session` cookie. `proxy.ts` lets only `/`, `/login`, `/signup` and `/api/auth/*` through without it, and keeps `/admin` and `/api/admin` for the admin role.

The web app is the only door to the services. It verifies the cookie and forwards the account id in an `x-user-id` header (a browser-sent one is always dropped). Each service reads it with the `userScope` middleware from `@proofr/db` (`/health` and `/outreach/dispatch` are exempt), and every query on user-owned data filters by `currentUser()`. In `SERVICES_MODE=remote` the services must therefore be reachable only from the web app. Scheduled sends run each job as the account that owns it.

## Contracts

| Service | Endpoints |
|---|---|
| profile | `POST /profile/parse` (PDF ≤ 5 MB, also saved as a resume), `POST /profile/extract`, `GET/PUT /profile`, `GET/POST /resumes`, `PUT /resumes/:id/default`, `DELETE /resumes/:id` |
| match | `GET /people`, `GET /people/:id`, `POST /match/rank`, `GET /explore?q&sector&stage&city&hiring&page`, `GET/POST /lists`, `GET/DELETE /lists/:id`, `POST /lists/:id/members`, `DELETE /lists/:id/members/:personId` |
| compose | `POST /compose/draft`, `POST /compose/batch` (≤ 20), `GET /drafts`, `PUT /drafts/:id`, `GET/POST /templates`, `DELETE /templates/:id` |
| outreach | `POST /outreach/send`, `GET /outreach/board`, `PATCH /outreach/:personId`, `GET/PUT /outreach/settings`, `GET/POST /outreach/schedule`, `DELETE /outreach/schedule/:id`, `POST /outreach/dispatch` (header `x-cron-secret`) |
| scraper | `POST /jobs {type: crawl\|verify, domains?, people?}`, `GET /jobs/:id`, `GET /health` |
| web admin (cookie) | `/admin`, `/admin/review`, `/admin/data`; `/api/admin/{login,logout,review,data/:table,scraper/*}` |

**Ranking** (deterministic, `packages/shared/src/scoring.ts`): same college 30, shared past employer 25, sector match 15, skills fit 10, same city or hometown 10, hiring 5, founder or C-level 5. Every matched signal becomes a reason label.

**Drafts:** 80 to 120 words, only facts both sides share, one clear ask. They come from a deterministic template in three tones; the user edits them.

**Sending:** manual and scheduled sends share `deliver()`. With `SAFE_MODE` on (the default) the recipient is forced to `TEST_RECIPIENT`; if that is unset the send is refused.

## Data model (Drizzle, Postgres on Neon)

`companies`, `people`, `emails` (status valid | catch_all | invalid | unknown, confidence, mx_provider), `user_profile`, `drafts` (with `resume_id`), `templates`, `outreach_events`, `send_jobs`, `sending_settings`, `lists`, `list_members`, and the staging tables `scrape_jobs` and `scrape_results`. `accounts` holds the logins, and every per-user table (`user_profile`, `drafts`, `outreach_events`, `templates`, `send_jobs`, `sending_settings`, `lists`) carries a `user_id` with no default. Resume PDFs are local files, not rows (D-025).

## Environment (`.env.example`)

`DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` (migrations, imports, scraper), `SERVICES_MODE` and `*_SVC_URL`, `SAFE_MODE`, `TEST_RECIPIENT`, `MAIL_TRANSPORT` with `GMAIL_*`, `CRON_SECRET`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `INSECURE_COOKIES`, `SCRAPER_SVC_URL`, `STORAGE_DIR`.
