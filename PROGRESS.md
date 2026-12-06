# Progress

_The AI tool updates this file after every stage. Newest notes at the top of the log._

**Now:** S1 done · **Next:** S2 · **Live URL:** — · **Repo:** —

## Stages
- [x] S0 Monorepo scaffold
- [x] S1 Data layer
- [ ] S2 Startup database
- [ ] S3 Email finder + report
- [ ] S4 profile-svc + onboarding
- [ ] S5 match-svc + people + drawer
- [ ] S6 compose-svc + review queue
- [ ] S7 outreach-svc + tracker
- [ ] S8 Deploy
- [ ] S9 UI polish
- [ ] S10 Methodology, video, README

## Manual tasks (only you can do these)
- [ ] Try Mapped (sign up if allowed from India) and take screenshots for the doc
- [x] Create a Neon project and put `DATABASE_URL` in `.env`
- [ ] Get a free Groq key (or install Ollama) and put it in `.env`
- [ ] Run `nc -vz gmail-smtp-in.l.google.com 25` to settle D-014
- [ ] Curate companies.csv / founders.csv / ground_truth.csv
- [ ] Set `TEST_RECIPIENT` to your own email
- [ ] Record the demo video

## Log
<!-- Format: ### S<N> — <date time> · built: … · skipped: … · risks: … · next: … -->

### S0 — 2026-12-06 · built: Turborepo/pnpm monorepo; Next.js 15 shell (sidebar, SAFE MODE banner, 4 placeholder pages); 4 Hono services with `/health`; `packages/shared` (zod health + service registry), `packages/config`; `/api/[svc]/[...path]` route for inprocess + remote; `.env.example`, `.gitignore`, CI (lint, typecheck, test) · skipped: `packages/db`, `packages/llm` and `tools/*` contents (later stages) · risks: shadcn is hand-set-up (Button only); remote mode verified only via `pnpm dev`, which runs all services · next: S1 data layer (needs `DATABASE_URL` from you)

### S1 — 2026-12-06 · built: `packages/db` (Drizzle schema for 6 tables, pgvector(384), migration `0000`, `createDb`, idempotent fake seed of 5 companies/8 people); Neon provisioned via `neon init`/`deploy` (`neon.ts`); `/api/auth` proxy for Neon Auth; root `.env` loaded by `next.config.ts` · skipped: no DB tests in CI (verified live: migrate, seed, pooled join query, vector ext); no login UI/middleware · risks: `@neon/auth` wants Next ≥16 (works on 15 in build + live sign-up/in/out); one smoke user left in Neon Auth; Supabase password was in old `.env`, rotate/delete that project · next: S2 startup database

### Off-plan (requested) — 2026-12-06 · built: Next 16 upgrade (D-023); DB connected via match-svc `GET /people`, `/people/:id` + zod contracts in `packages/shared`; frontend shells for all 5 screens (onboarding form, people table + filters + drawer, review queue/editor, tracker board) · skipped: CV parsing, ranking/scores/connections, drafting, sending, persisting tracker/drafts/profile (all local state or disabled buttons) · risks: UI untested in a real browser (only curl + build); fake seed data still in DB · next: S2 (real startup data), then S4–S7 to make the shells functional

### S2 (partial) — 2026-12-06 · built: `tools/data-pipeline` `ingest:yc` (writes `data/yc_india_raw.csv`, 154 rows) and `import:yc` (idempotent upsert, `source='yc-oss'`); 7 unit tests · skipped: founders (yc-oss has none), curated CSVs, embeddings, the other ~100-company curation · risks: People page still lists only the 8 fake people; companies with no people don't appear in the UI yet · next: founders.csv curation + import-curated, embed.ts

### Cleanup — 2026-12-06 · deleted the fake seed rows from Neon (DB now: 154 yc-oss companies, 0 people, so People/Review/Tracker show empty states until founders are imported). `db:seed:fake` script kept for local testing; do not run it against the shared DB.
