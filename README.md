# Coldmail India

Warm outreach to Indian startup founders. You add your background, it ranks founders by what you
have in common with them, writes a short personal email to each one, sends a **test to yourself**,
and tracks the conversation. An admin side collects and verifies the founder data.

**For you**

1. **About you:** upload a CV (PDF), answer a few questions, keep several named resumes.
2. **Explore / People:** browse every founder with filters, or see them ranked by what you share, with reasons. Save picks into lists.
3. **Drafts:** an 80 to 120 word email per person, built only from facts you share. Edit with merge tags, use templates, see a live preview and a deliverability score, pick which resume to attach. Drafts autosave.
4. **Schedule:** emails go out inside business hours, a few minutes apart, under a daily cap.
5. **Conversations:** a board from Drafted to Closed with notes and follow-up dates. A reply cancels queued follow-ups.

**For the admin** (`/admin`, password protected)

- Start crawl, verify and import jobs on the local Python scraper and watch their progress.
- Review what the scraper found, with its source link, and approve it into the main tables.
- Browse, edit and export the companies, people and emails tables; see verification stats.

## Safe by default

`SAFE_MODE` is on unless you set it to `false`. While it is on, every send, manual or scheduled, goes to
`TEST_RECIPIENT` whatever the founder's address is, and a banner says so on every screen. If `TEST_RECIPIENT`
is unset the send is refused, never redirected to a founder. Manual and scheduled sends share one code path,
and unit tests cover the guard on both.

## Run it

You need Node 22+, pnpm, and [uv](https://docs.astral.sh/uv/) for the Python scraper. The database is Neon Postgres.

```bash
pnpm install
cp .env.example .env     # DATABASE_URL, DATABASE_URL_UNPOOLED, TEST_RECIPIENT, CRON_SECRET, ADMIN_PASSWORD
pnpm --filter @coldmail/db db:migrate

# Load data (all idempotent; the CSVs are committed in data/)
pnpm --filter @coldmail/data-pipeline ingest:yc && pnpm --filter @coldmail/data-pipeline import:yc
pnpm --filter @coldmail/data-pipeline ingest:yc-founders && pnpm --filter @coldmail/data-pipeline import:yc-founders
pnpm --filter @coldmail/data-pipeline ingest:non-yc && pnpm --filter @coldmail/data-pipeline import:curated

pnpm dev                 # web on :3000, services on :4001-4004
pnpm dispatch:watch      # optional: sends due scheduled emails every 30 s
cd services/scraper-svc && uv run scraper serve   # optional: the admin panel's scraper, on :4005
```

| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Pooled URL for the app, direct URL for migrations, imports and the scraper |
| `SAFE_MODE`, `TEST_RECIPIENT` | The guard above |
| `CRON_SECRET` | Needed by `POST /outreach/dispatch`; with it unset nothing can be dispatched |
| `ADMIN_PASSWORD` | Gates `/admin`; with it unset the panel stays closed |
| `SCRAPER_SVC_URL` | Where the admin panel finds the scraper (default `http://localhost:4005`) |
| `STORAGE_DIR` | Local folder for resumes (default `./storage`, never committed) |
| `MAIL_TRANSPORT` | `ethereal` (fake inbox, default) or `gmail` with `GMAIL_USER` and `GMAIL_APP_PASSWORD` |
| `LLM_PROVIDER` | `groq` (needs `GROQ_API_KEY`), `ollama`, or `template`. Any failure falls back to the template |
| `SERVICES_MODE` | `inprocess` (one deploy) or `remote` (each service on its own port) |

## Check it

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test   # Oxlint, Oxfmt, tsc, vitest, ruff, pytest
pnpm --filter @coldmail/web build && pnpm --filter @coldmail/web exec next start   # then, in another shell:
pnpm --filter @coldmail/web e2e                                  # HTTP tests: CV to tracker
```

## How it is built

A pnpm and Turborepo monorepo. Next.js 16 for the web app, four small Hono services behind it, and one Python service.

```
apps/web            Next.js UI, admin panel, /api/<service> proxy (services mount in-process, or are forwarded over HTTP)
services/           profile (CV, facts, resumes), match (ranking, explore, lists), compose (drafts, templates),
                    outreach (send, scheduler, tracker), scraper-svc (Python: crawl, verify; staging tables only)
packages/shared     zod contracts, ranking score, deliverability rules, slot planner (services never import each other)
packages/db         Drizzle schema, migrations, client   packages/llm  groq | ollama | template
packages/storage    local file storage and the resume library
tools/              data-pipeline (YC + Wikipedia ingest), email-finder (Node MX + SMTP probe + report)
```

Ranking is a deterministic weighted sum with a label for every matched signal, not an LLM
(`packages/shared/src/scoring.ts`). Method, measured numbers and trade-offs are in
[`docs/METHODOLOGY.md`](docs/METHODOLOGY.md); every choice and its reason is in [`DECISIONS.md`](DECISIONS.md).

## What is real and what is not

- **Data:** 154 active India-HQ YC companies and about 290 founders from public YC pages, plus 15 non-YC
  companies and 19 founders from Wikipedia. Every record keeps a `source_url`. LinkedIn is stored as a link only.
- **Backgrounds are thin:** schools and past employers are parsed from short bios, so most founders have none.
  Rankings lean on sector, hiring and title until the data is curated.
- **Emails:** 295 of 307 founders were probed over SMTP: 79 valid, 170 catch-all (not confirmable by probing), 12 invalid, 46 inconclusive (`data/email_report.md`). Accuracy against published addresses was not measured.
- **Not done:** deployment (S8), the demo video, and the hand-curated 100-startup list.
- **Sources:** Entrackr is not used. Its terms forbid automated collection (D-029).

## Working on it

`PROGRESS.md` says what is done, `PLAN.md` and `PHASE2.md` have the stages, `ARCHITECTURE.md` the contracts, and
`CLAUDE.md` the rules for an AI coding tool: no secrets in the repo, SAFE_MODE stays on, no scraping against a site's terms.
