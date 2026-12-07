# Decisions

One line per decision: what, and why. **Open** items have a default the code already uses. Superseded entries are removed.

## Stack and shape

- **Web:** Next.js 16 (App Router), TypeScript strict, Tailwind. Fast to a polished UI.
- **Services with one-deploy fallback:** four Hono services, each exporting `app`; `SERVICES_MODE=inprocess` mounts them in Next, `remote` runs them separately. Real boundaries without four deploys.
- **Contracts:** zod schemas in `packages/shared`, validated on both sides.
- **Database:** Neon Postgres + Drizzle (`postgres` driver). Free, serverless, branching. In Singapore, about 0.15 s per call.
- **Ranking is deterministic, not an LLM:** weighted signals with reason labels. Explainable, fast, free, testable. No model writes or extracts.
- **No embeddings:** sector and skills match by tag and keyword overlap through a synonym map. Exact tags are as accurate at this size and need no model. The unused `embedding` column is dropped in migration 0006.
- **Neon in Singapore** (about 95 ms round trip). Set Vercel functions to the same region when deploying.
- **Design:** one shared set of UI components, a stepper as the only navigation.

## Safety and data rules

- **SAFE_MODE:** on by default; the recipient is forced to `TEST_RECIPIENT`, a banner shows on every screen, tests cover it. The brief forbids emailing real founders.
- **No open-tracking pixels:** they hurt deliverability and privacy; statuses are manual.
- **No LinkedIn scraping:** URLs are stored as links only. Founder facts come from YC pages, company sites and Wikipedia, each with a `source_url`.
- **Scraper scope:** only a company's own pages and the yc-oss dataset; robots.txt respected, 1 request per second per domain, an identifying User-Agent. No Google results, no GitHub commit emails.
- **Non-YC startups from Wikipedia:** hand-picked names, facts only from each summary. Entrackr is not used: its terms forbid automated collection.
- **robots.txt handling:** fetched before any page; 4xx means no rules, 5xx or unreachable means skip the site, each disallowed path is logged.

## Email verification and scraping

- **Verifier is a local Python service** (`services/scraper-svc`: FastAPI, Typer, uv): SMTP probing needs outbound port 25, which serverless hosts block, and Python's DNS and parsing libraries are mature. Results go to staging tables for admin approval.
- **Confidence scale:** valid 90, catch-all with known pattern 70, catch-all guessed 45, unknown 20; a 4xx or unreachable port never counts as invalid. Port 25 was open on 7 Dec, so the verifier runs on the laptop.
- **Admin ops live in the web app:** stats, review, table browser and CSV are server-only code in `apps/web/lib/admin` behind the `proxy.ts` gate (admin role). Inline edits are limited to a column whitelist; CSV cells starting `= + - @` are quoted. Explorer and lists are in match-svc, filtering in memory (revisit past a few thousand founders).

## Product

- **Editor:** plain text first, sent as plain text. TipTap skipped for a textarea with merge tags, preview, templates and autosave; `templates.user_id` defaults to 1.
- **Scheduler trigger:** a local worker (`pnpm dispatch:watch`) calls the dispatcher every 30 s with `CRON_SECRET`; jobs are claimed with `FOR UPDATE SKIP LOCKED`. Manual and scheduled sends share `deliver()`; dispatch fails closed without the secret; defaults Tue-Thu, 09:30-11:30 in the chosen timezone, 20 a day, 3-8 min apart; 3 attempts with backoff; a `replied` status cancels queued jobs.
- **Resumes:** local files with a default and a per-draft choice (default, none, or a specific one); the PDF is attached as `Resume.pdf`; scheduling copies the file key into `send_jobs`; a missing file fails the send visibly.
- **Storage:** Neon for structured data; resumes as local files through `packages/storage` (one interface, S3 or R2 can replace it). Drafts still live in Postgres.

## No LLM

- **No LLM:** drafts are deterministic templates and the CV is read by rules; users edit both. No keys, no cost, no latency, and nothing leaves the machine. A 0.5B in-browser model was tested and failed (786 MB, invented facts, ignored length); a local Ollama model would work but adds a daemon and a multi-GB download for a modest gain over the template.

## Accounts

- **Accounts:** open signup with email and password, no new dependency (Node's scrypt, an HMAC-signed 14-day cookie, a small in-memory attempt limit). One `accounts` table with a `role`; the admin is an account with `role = admin`, created from `ADMIN_EMAIL` and `ADMIN_PASSWORD` or `pnpm create-admin`, which replaces the separate admin password. Data is separated by `user_id` on every user-owned table, with the old default of 1 removed so a missed query fails instead of leaking; services read the account from an `x-user-id` header that only the web app sets (an `AsyncLocalStorage` scope in `@proofr/db`). Real account ids start at 2 so nobody inherits the old demo data (user 1). Not built: email verification, password reset and sign-in with a provider; with open signup anyone can create an account.

## Deployment

- **Docker, one container:** the web app, the scraper (localhost only) and the send worker run in one image because the scraper must share a machine with the app and resumes need a persistent volume. Fly.io was tried and dropped; its generated config is removed. Login is built in (see Accounts); put HTTPS in front of it (`DEPLOY.md`).

## Open

- **Test-send transport:** default Ethereal; a Gmail app password to yourself for the demo video.
- **Curated database size and selection:** default about 100 startups and 150 founders, India HQ, active, early stage; today the data is "YC India, active" plus 15 Wikipedia companies.
