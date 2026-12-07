# Coldmail India — handover pack

A cold-emailing tool for startups in India. You add your background, it ranks Indian
startup founders by what you have in common with them, writes a personalised email to
each one, sends a **test** to yourself, and tracks your outreach.

**Deadline:** Mon 7 Dec 2026, 6:00 PM IST. Aim to submit by 5:00 PM.

## Start here (every time you come back)

1. Read `PROGRESS.md`: what's done and what's next.
2. Read `DECISIONS.md`: anything marked **OPEN** needs your call. Each one has a default.
3. Paste the prompt from `PROMPT.md` into your AI coding tool. It does one stage, then pushes.

## Files

| File                 | What it's for                                                |
| -------------------- | ------------------------------------------------------------ |
| `CLAUDE.md`          | Rules for the AI coding tool. Copy it to the repo root.      |
| `PROMPT.md`          | The one short prompt for incremental pushes, plus a variant for each stage. |
| `PLAN.md`            | Stages S0–S16, each with tasks, acceptance checks, a time box and a commit message. |
| `PHASE2.md`          | Specs for the added features: Python scraper, admin panel, editor, scheduler, resumes, explorer. |
| `ARCHITECTURE.md`    | Monorepo layout, services, API contracts, data model, env vars. |
| `DECISIONS.md`       | Decision log: what's decided, why, and what's still open.    |
| `DATA_AND_EMAILS.md` | How the startup database is sourced, the founder-email method and its cost. |
| `PROGRESS.md`        | Live checklist. The AI tool updates it after every stage.    |

## Non-negotiables

- `SAFE_MODE=true` by default. Every send goes to `TEST_RECIPIENT`. Never email real founders.
- No API keys in the repo. Only `.env.example` with empty values.
- No LinkedIn scraping. Respect robots.txt and each site's terms. Store a `source_url` for every fact.