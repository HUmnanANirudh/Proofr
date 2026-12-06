# CLAUDE.md — rules for working in this repo

## Before every task
1. Read `PROGRESS.md` and find the next unchecked stage.
2. Read that stage in `PLAN.md`, plus `ARCHITECTURE.md` and `DECISIONS.md`.
3. Do **only that stage**. Do not start the next one.

## Hard rules
- **Never commit secrets.** Only `.env.example` with empty values. `.env*` stays in `.gitignore`.
- **SAFE_MODE is on by default.** `outreach-svc` must send to `TEST_RECIPIENT` whatever the
  founder's address is, and the UI must show a banner saying so. Never remove this guard.
- **No scraping against terms.** No LinkedIn. Check robots.txt before any automated fetch.
  Store a `source_url` for every founder fact.
- **Contracts live in `packages/shared`** (zod). Services and web import types from there. Never duplicate them.
- **Services stay independent.** A service may import `packages/*` but never another service.
  Services talk over HTTP through the contracts in `ARCHITECTURE.md`.
- **The LLM is optional at runtime.** Every LLM call needs a template fallback so the flow never breaks.
- Use the stack in `DECISIONS.md`. Changing it means adding a new decision entry first.

## After every stage
1. Run `pnpm lint && pnpm typecheck && pnpm test` (tests can be minimal, but must pass).
2. Update `PROGRESS.md`: tick the stage, note what was built, anything skipped, and the next step.
3. Record any new choice in `DECISIONS.md` (next D-number, status DECIDED, one-line why).
4. Commit with the stage's commit message from `PLAN.md`, then `git push`.
5. Stop and print a 5-line summary: built / skipped / risks / next stage / any OPEN decisions.

## Style
- TypeScript strict. Server-side validation with zod at every service boundary.
- Small files. No dead code. Clear empty, loading and error states in the UI.
