# Decision log

Format: **ID — title** · status · decision · why · alternative. New entries go at the bottom.
**OPEN** entries need your call. Until then, the AI tool uses the default.

## Decided

**D-001 — Web framework** · DECIDED
Next.js 15 (App Router) + TypeScript strict + Tailwind + shadcn/ui.
Why: fast to a polished UI, deploys free on Vercel. Alt: Vite + React (no SSR, more glue).

**D-002 — Microservices with a single-deploy fallback** · DECIDED
Four Hono services (profile, match, compose, outreach) in a Turborepo, each exporting its
`app`. `SERVICES_MODE=inprocess` mounts them in Next.js route handlers; `remote` runs them separately.
Why: real service boundaries and contracts without four deploys putting the demo at risk.
Alt: services as separate Next.js apps (heavier), or a plain monolith (weaker architecture story).

**D-003 — Contracts** · DECIDED
zod schemas in `packages/shared`, used for validation on both sides. Why: one source of truth.

**D-004 — Database** · SUPERSEDED by D-021
Supabase Postgres, free tier, + Drizzle ORM + pgvector. Why: free, hosted, vector support.
Alt: Neon (also fine) or SQLite/Turso.

**D-005 — Ranking is deterministic, not LLM** · DECIDED
Weighted signals with reason labels (weights in ARCHITECTURE.md). Why: explainable, fast, free,
testable. The LLM is used only for extraction and writing.

**D-006 — Embeddings** · SUPERSEDED by D-025
all-MiniLM-L6-v2 through transformers.js, computed at seed time (384-dimensional). Why: free and local.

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

## Added during build

**D-018 — Web route forwards with `app.fetch`, not `hono/vercel`** · DECIDED
`apps/web/lib/services.ts` strips `/api/<svc>` and calls the service `app.fetch` (inprocess) or proxies over HTTP (remote), so service routes are mounted at `/` in both modes.
Why: one tiny code path for both modes, and no per-service basePath. Alt: `hono/vercel` `handle` per service.

**D-019 — Tailwind v4 and a hand-written shadcn setup** · DECIDED
Tailwind 4 (`@tailwindcss/postcss`), `components.json` plus `cn`/Button written by hand; more components get added as stages need them.
Why: no tailwind.config and no interactive CLI in an unattended run.

**D-020 — Tooling** · DECIDED
Single root flat ESLint config (typescript-eslint) shared from `packages/config`; vitest per package; pnpm 12 `allowBuilds` permits esbuild's install script.
Why: one lint command, minimal config.

**D-021 — Database host: Neon instead of Supabase** · DECIDED
Neon Postgres + Drizzle + pgvector via the `postgres` driver (kept per Neon's "preserve the existing driver" guidance). App uses the pooled `DATABASE_URL` with `prepare: false`; migrations use `DATABASE_URL_UNPOOLED`. Supersedes D-004's host only.
Why: you chose it; the Supabase direct host is IPv6-only and unreachable from this machine. Provisioned with `neon init`/`neon deploy` (`neon.ts`).

**D-022 — Neon Auth provisioned, wired as a proxy only** · DECIDED
`auth: true` in `neon.ts`; `/api/auth/[...path]` proxies Managed Better Auth via `@neon/auth` (works on Next 15 despite its `>=16` peer). No login UI or middleware, so D-007 (no auth) still holds for the demo.
Why: you asked for the service; protecting routes would break the single-user flow. Alt: Next 16 upgrade, login UI (revisit if you want real login).

**D-023 — Next.js 16** · DECIDED
Upgraded `apps/web` from 15 to 16.5 (React 19.3); supersedes the version in D-001. Why: you asked, and `@neon/auth` needs Next ≥ 16 (resolves D-022's peer mismatch).

**D-024 — Interim company source: yc-oss, India-HQ, Active** · DECIDED
`tools/data-pipeline` ingests yc-oss `companies/all.json` (open dataset, no robots.txt) and keeps companies whose first listed location ends in "India" and status is Active (154). Imported with `source='yc-oss'`, `source_url` = the YC page; stage is yc-oss's Early/Growth.
Why: you asked for it for now; HQ-only follows D-016's "India HQ". The dataset has no founders, so people still come from curation (S2) and the 8 fake people remain until then.

**D-025 — No embeddings for now; keyword sector match** · DECIDED
Drop `embed.ts` and the transformers.js dependency from S2. The sector signal (15 pts) matches the user's chosen sectors/interests against company `sector` and YC tags by keyword (PLAN cut line 3). The `companies.embedding` column stays, unused, so embeddings can be added later if keyword matching proves weak.
Why: the 15-point signal doesn't justify a ~90 MB model, slow first run and pgvector queries. Alt: embeddings (D-006).

**D-026 — Oxlint + Oxfmt instead of ESLint** · DECIDED
Linting is `oxlint` (`.oxlintrc.json`, migrated from the ESLint flat config with `@oxlint/migrate`, same rule set) and formatting is `oxfmt` (`.oxfmtrc.json`; markdown, lockfile, `data/` and generated migrations are ignored). `pnpm lint` and `pnpm format:check` run in CI. Supersedes the ESLint part of D-020.
Why: you asked for it; it is much faster and has one fewer config package.

**D-027 — Database region: Singapore** · DECIDED
New Neon project `Proofr-sg` (`aws-ap-southeast-1`), linked via `neon init` (branch `main`); supersedes the us-east-2 project from D-021. A project's region cannot be changed, so data was re-imported from the committed CSVs (profile, drafts and tracker test data were not copied). Round trip fell from ~250 ms to ~95 ms.
Why: you asked for speed from India. When deploying (S8), put the Vercel functions in Singapore (`sin1`) too, or the gain is lost. The old project (`winter-resonance-77379127`) is still there; delete it when you are happy.

**D-028 — Non-YC startups from Wikipedia** · DECIDED
~35 well-known Indian non-YC startups are listed by name in `non-yc-seed.ts` (15 had a verifiable Wikipedia page and founder: 15 companies, 19 founders; the rest were dropped, not guessed); description, bio and background come only from each Wikipedia summary, which is also the `source_url`. A founder is dropped unless their summary mentions the company. Imported with `source='curated'`; `is_hiring` is false because it is unknown.
Why: sourced and checkable, no scraping of LinkedIn. These are mostly late-stage companies, not 10-500 person teams (D-016).

**D-029 — Entrackr is not used as a data source** · DECIDED
Entrackr's robots.txt allows crawling, but its Terms of Use forbid "systematic or automated data collection (scraping, data mining, data extraction)" and storing its material elsewhere without written consent. CLAUDE.md rule: no scraping against terms. Wikipedia (API use allowed, rate limits honoured) stays the source for non-YC startups. Options if Entrackr is wanted: get written permission from Entrackr, or read it by hand and enter facts into a CSV yourself with the article URL as `source_url`.

**D-030 — UI direction: warm, calm, plain-spoken** · DECIDED
Warm paper neutrals, one teal accent, Figtree. One header nav (the four steps) replaces the sidebar and the stepper. Shared `ui/` pieces (Button, Field, EmptyState, PageHeader, Chip, Notice) and `lib/api.ts` replace repeated class strings and fetch helpers. Native `<dialog>` for the profile drawer. Copy names the action and the recovery.
