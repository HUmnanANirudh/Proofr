# Coldmail India — handover pack

A cold-emailing tool for startups in India. You add your background, it ranks Indian
startup founders by what you have in common with them, writes a personalised email to
each one, sends a **test** to yourself, and tracks your outreach.

**Deadline:** Mon 7 Dec 2026, 6:00 PM IST. Aim to submit by 5:00 PM.

## Run it

```bash
pnpm install
cp .env.example .env        # set DATABASE_URL (Neon), TEST_RECIPIENT; optionally GROQ_API_KEY
pnpm --filter @coldmail/db db:migrate
pnpm --filter @coldmail/data-pipeline ingest:yc && pnpm --filter @coldmail/data-pipeline import:yc
pnpm --filter @coldmail/data-pipeline ingest:yc-founders && pnpm --filter @coldmail/data-pipeline import:yc-founders
pnpm --filter @coldmail/data-pipeline ingest:non-yc && pnpm --filter @coldmail/data-pipeline import:curated   # optional: non-YC startups from Wikipedia
pnpm dev                    # web on :3000, services on :4001-4004
```

Checks: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test`.
End to end (needs a running, seeded app): `pnpm --filter @coldmail/web build && pnpm --filter @coldmail/web exec next start`, then `pnpm --filter @coldmail/web e2e`.
Email finder (run where outbound port 25 is open): `pnpm --filter @coldmail/email-finder verify`.

Flow: Background (CV + answers) -> People (ranked, with reasons) -> Draft emails -> Review (edit, regenerate, send test) -> Tracker.
Methodology and measured numbers: `docs/METHODOLOGY.md`.

## Start here (every time you come back)

1. Read `PROGRESS.md`: what's done and what's next.
2. Read `DECISIONS.md`: anything marked **OPEN** needs your call. Each one has a default.
3. Ask your AI coding tool to take the next stage in `PLAN.md`; it follows `CLAUDE.md`.

## Files

| File | What it's for |
|---|---|
| `CLAUDE.md` | Rules for the AI coding tool. Copy it to the repo root. |
| `PLAN.md` | Stages S0–S10, each with tasks, acceptance checks, a time box and a commit message. |
| `ARCHITECTURE.md` | Monorepo layout, services, API contracts, data model, env vars. |
| `DECISIONS.md` | Decision log: what's decided, why, and what's still open. |
| `DATA_AND_EMAILS.md` | How the startup database is sourced, the founder-email method and its cost. |
| `PROGRESS.md` | Live checklist. The AI tool updates it after every stage. |

## Non-negotiables

- `SAFE_MODE=true` by default. Every send goes to `TEST_RECIPIENT`. Never email real founders.
- No API keys in the repo. Only `.env.example` with empty values.
- No LinkedIn scraping. Respect robots.txt and each site's terms. Store a `source_url` for every fact.
