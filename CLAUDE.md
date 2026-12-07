# CLAUDE.md — rules for working in this repo

Read `docs/ARCHITECTURE.md` and `docs/DECISIONS.md` first. Changing the stack means adding a decision entry first.

## Hard rules

- **Never commit secrets.** Only `.env.example` with empty values. `.env*` stays in `.gitignore`.
- **SAFE_MODE is on by default.** `outreach-svc` sends to `TEST_RECIPIENT` whatever the founder's address is, for manual and scheduled sends alike, and the UI shows a banner. Never remove this guard.
- **No scraping against terms.** No LinkedIn. Check robots.txt before any automated fetch. Store a `source_url` for every founder fact.
- **Contracts live in `packages/shared`** (zod). Services and web import types from there; never duplicate them.
- **Services stay independent.** A service may import `packages/*`, never another service. They talk over HTTP through the contracts in `docs/ARCHITECTURE.md`.
- **Accounts and data.** Every query on user-owned data filters by `currentUser()` (`@proofr/db`); user-owned tables have a `user_id` with no default. Services trust the `x-user-id` header, which only `apps/web` sets from a verified session; never read a user id from a request body or from the browser. `/admin` is for `role = admin` only.
- **No LLM.** Drafts are deterministic templates the user edits; the CV is read by rules and the user fixes the profile by hand. Adding a model needs a decision entry first.
- **The Python service** (`services/scraper-svc`: uv, ruff, pytest) writes only to staging tables. Resumes live in local files through `packages/storage`; never commit `storage/`.

## Before you finish

Run `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test`, and record any new choice in `docs/DECISIONS.md`.

## Style

TypeScript strict, zod validation at every service boundary, small files, no dead code, clear empty, loading and error states in the UI.

## Web app

Server components by default; `"use client"` only on small interactive leaves, never on a page. Pages fetch their data on the server (`lib/clients.ts`) and keep filters, paging and the open item in the URL. Mutations are leaves: `ApiButton` for a plain call, or a small form that calls the API and then `router.refresh()`. Components live in a folder per feature (`components/people`, `drafts`, `schedule`, …); `shared/` and `ui/` are for what several features use.
