# Coldmail India

Warm outreach to Indian startup founders. You add your background, it ranks founders by what you
have in common with them, writes a short personal email to each one, sends a **test to yourself**,
and tracks the conversation.

1. **About you:** upload a CV (PDF) and answer a few questions. Everything it reads stays editable.
2. **People:** founders ranked by shared school, past employer, sector, city and more, each with the reasons.
3. **Drafts:** an 80 to 120 word email per person, built only from facts you share. Edit, rewrite in a tone, send a test.
4. **Conversations:** a board from Drafted to Closed, with notes and follow-up dates.

## Safe by default

`SAFE_MODE` is on unless you set it to `false`. While it is on, every send goes to `TEST_RECIPIENT`
whatever the founder's address is, and a banner says so on every screen. If `TEST_RECIPIENT` is unset
the send is refused, never redirected to a founder. There is a unit test and an end-to-end test for this.

## Run it

You need Node 22+ and pnpm. The database is Neon Postgres (this repo is set up for a Singapore project).

```bash
pnpm install
cp .env.example .env     # set DATABASE_URL, DATABASE_URL_UNPOOLED, TEST_RECIPIENT; GROQ_API_KEY is optional
pnpm --filter @coldmail/db db:migrate

# Load data (all idempotent)
pnpm --filter @coldmail/data-pipeline ingest:yc && pnpm --filter @coldmail/data-pipeline import:yc
pnpm --filter @coldmail/data-pipeline ingest:yc-founders && pnpm --filter @coldmail/data-pipeline import:yc-founders
pnpm --filter @coldmail/data-pipeline ingest:non-yc && pnpm --filter @coldmail/data-pipeline import:curated   # optional

pnpm dev                 # web on :3000, services on :4001-4004
```

The CSVs are committed in `data/`, so the `ingest:*` steps only need re-running to refresh them.

| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Pooled URL for the app, direct URL for migrations and imports |
| `SAFE_MODE`, `TEST_RECIPIENT` | The guard above |
| `MAIL_TRANSPORT` | `ethereal` (fake inbox, default) or `gmail` with `GMAIL_USER` and `GMAIL_APP_PASSWORD` |
| `LLM_PROVIDER` | `groq` (needs `GROQ_API_KEY`), `ollama`, or `template`. Any failure falls back to the template, so the flow never breaks |
| `SERVICES_MODE` | `inprocess` (one deploy) or `remote` (each service on its own port) |

## Check it

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test       # Oxlint, Oxfmt, tsc, vitest
pnpm --filter @coldmail/web build && pnpm --filter @coldmail/web exec next start   # then, in another shell:
pnpm --filter @coldmail/web e2e                                      # 12 HTTP tests: CV to tracker
```

## How it is built

A pnpm and Turborepo monorepo. Next.js 16 for the web app and four small Hono services behind it.

```
apps/web            Next.js UI + /api/<service> proxy (mounts the services in-process, or forwards over HTTP)
services/           profile (CV + facts), match (ranking), compose (drafts), outreach (send + tracker)
packages/shared     zod contracts, ranking score, service helpers (services never import each other)
packages/db         Drizzle schema, migrations, client       packages/llm   groq | ollama | template
tools/data-pipeline YC + Wikipedia ingest and import         tools/email-finder   MX, patterns, SMTP probe, report
```

Ranking is a deterministic weighted sum with a label for every matched signal, not an LLM
(see `packages/shared/src/scoring.ts`). Details and measured numbers are in
[`docs/METHODOLOGY.md`](docs/METHODOLOGY.md); every choice and its reason is in [`DECISIONS.md`](DECISIONS.md).

## What is real and what is not

- **Data:** 154 active India-HQ YC companies and about 290 founders from public YC pages, plus 15 non-YC
  companies and 19 founders from Wikipedia. Every record keeps a `source_url`. LinkedIn is stored as a link only.
- **Backgrounds are thin:** schools and past employers are parsed from short bios, so most founders have none.
  Rankings lean on sector, hiring and title until the data is curated.
- **Emails are guesses:** the finder checks MX records and the provider, then ranks address patterns. Real
  verification needs outbound port 25, which was blocked where this was built, so **0 addresses are verified**
  and no accuracy figure has been measured. Run `pnpm --filter @coldmail/email-finder verify` from a host with port 25 open.
- **Not done:** deployment, the demo video, and the hand-curated 100-startup list.
- **Sources:** Entrackr is not used. Its terms forbid automated collection (see D-029).

## Working on it

`PROGRESS.md` says what is done, `PLAN.md` has the stages, `ARCHITECTURE.md` the contracts, and `CLAUDE.md`
the rules for an AI coding tool: no secrets in the repo, SAFE_MODE stays on, no scraping against a site's terms.
