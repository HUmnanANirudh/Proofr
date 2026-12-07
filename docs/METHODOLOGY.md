# Methodology

## Approach
Pick people by what you share with them, write a short factual email, send a test only to yourself, and track the conversation. Everything on screen is explainable: each ranked person lists the reasons behind their score.

## Architecture
Turborepo + pnpm monorepo. Next.js 16 web app and four small Hono services (`profile`, `match`, `compose`, `outreach`), each exporting its `app`. `SERVICES_MODE=inprocess` mounts them inside Next route handlers (one deploy); `remote` proxies to each service over HTTP. Contracts are zod schemas in `packages/shared`; services never import each other. Data lives in Neon Postgres via Drizzle.

## Ranking (deterministic, D-005)
Weighted sum, 0-100: same college 30, shared past employer 25, sector match 15, skills fit 10, same city or hometown 10, company hiring 5, founder/C-level title 5. Each matched signal becomes a label ("Both IIT Delhi", "Ex-Razorpay like you"). Sector matching is by keyword (D-025: no embeddings). The scoring is pure code with unit tests.

## Database of startups (as built)
- **Companies:** 154 active, India-HQ companies (plus the non-YC set below) from the open yc-oss dataset (D-024). HQ means the first listed location ends in "India". Each row keeps its YC page as `source_url`.
- **Founders:** 289 active founders read from the public YC company pages (robots.txt allows `/companies/<slug>`; 1 request per second, identifying user agent). LinkedIn is stored only as a link, never scraped (D-011).
- **Backgrounds:** schools and past employers are derived from founder bios by narrow regexes: 76 of 289 founders have a school and 43 have a past employer. Most bios are short or empty, so the college and employer signals fire for few people. Hand curation or an LLM pass would raise this.
- **Non-YC startups:** 15 well-known companies and 19 founders (D-028). Names are hand-picked; description, bio and background come only from each Wikipedia summary, which is the `source_url`, and a founder is kept only if their summary mentions the company. About 20 candidates were dropped because no matching page was found. Entrackr was considered and rejected because its terms forbid automated collection (D-029).
- **Not done:** the hand-checked 100-startup curation (D-015, D-016). The data is mostly "YC India, active", not "startups you would want to join".

## Founder emails (as built)
Pipeline: MX lookup and provider detection -> five pattern candidates ordered by how often founders use them -> SMTP `RCPT TO` probe (never `DATA`) with a random-address catch-all check, throttled to 1 probe per domain per 2 s -> confidence score.

**Measured result (7 Dec, port 25 open):** 295 of 307 founders probed over SMTP, 12 have no MX. 79 are `valid` (25.7%), 170 `catch_all` (55.4%), 12 `invalid` (3.9%) and 46 `unknown` (15.0%, greylisted or inconclusive replies). By provider: Google 257, Microsoft 16, other 22. More than half of the domains accept every address, which is why a probe alone cannot confirm them; those keep a pattern-based confidence and are the share to send to a paid finder such as Hunter. **Ground-truth accuracy was not measured**: `--ground-truth data/ground_truth.csv` is implemented but needs the 15-20 publicly published founder emails, a manual task. The probe never sends `DATA`, so no founder received anything.

Cost per 1,000 founders (estimates from published prices, not measured): DIY about $5 (a VPS with port 25), Hunter only about $25, hybrid (DIY, then Hunter for the catch-all and unknown share) about $12-15, re-estimated from the measured catch-all rate: with 55% catch-all and 15% unknown, about 70% of founders would go to Hunter, so the hybrid cost is closer to $25 than $12.

## Safety
`SAFE_MODE` defaults to on. `resolveRecipient` forces every send to `TEST_RECIPIENT`, refuses to send if it is unset, and never falls back to the founder. A banner shows on every screen, test emails carry a "this would have gone to X" line, and unit tests cover the guard.

## Scraper and admin review (S11, S15)
A local Python service (`services/scraper-svc`, uv, FastAPI + Typer) crawls only a company's own pages (`/`, `/about`, `/team`,
`/company`, `/contact`, `/careers`, `/press`; at most 8 pages, 1 request per second per domain, an identifying User-Agent).
**robots.txt is fetched first**: a 4xx means no rules, a 5xx or unreachable means the site is skipped (RFC 9309), and each
disallowed path is logged. It extracts founder names and titles (cards and inline forms), published `@domain` addresses
(visible text, `mailto:`, Cloudflare-protected and "name [at] domain [dot] com" forms), infers the company's address pattern,
then verifies addresses (MX, RCPT probe, catch-all probe, confidence 90 / 70 / 45 / 20). It writes only to `scrape_jobs` and
`scrape_results`. Nothing reaches `people` or `emails` until an admin approves it in `/admin/review`, where each row shows its source URL.
**Measured:** a crawl of 30 company domains read 25 robots.txt files, skipped 1 unreachable site, and staged 38 founders and 19 published
addresses from 21 domains; verifying those 38 gave 11 valid, 15 catch-all, 0 invalid and 12 unknown. Founder pages are the limit:
many sites list nobody, so crawling complements the YC data rather than replacing it.

## Editor and deliverability (S12)
Plain text with merge tags (`{{first_name}}`, `{{company}}`, `{{shared_fact}}`, `{{my_name}}`), a live preview, saved templates and a 3 s autosave.
A rule-based check scores each draft out of 100 before it can be sent: 50-150 words, 2-8 word subject without shouting, at most one link and no
shorteners, no attachment on a first email, no spam words, the first name and a shared fact present, a polite opt-out line, no unfilled tags.
It is advice, not a gate.

## Scheduler and why it avoids spam (S13)
Scheduling copies the subject, body and resume path into `send_jobs`. A planner picks the next free slots on the chosen weekdays (default Tue-Thu),
inside a window in the chosen timezone (default 09:30-11:30 IST), under a daily cap (default 20) and 3-8 minutes apart at random. A dispatcher
claims due jobs with `FOR UPDATE SKIP LOCKED`, retries twice with backoff, and sends through the same SAFE_MODE-guarded path as a manual send. A
reply cancels that person's queued jobs. What keeps it out of spam: sending from your own authenticated mailbox, low volume, human-like gaps,
business-hours timing, plain text, no tracking pixels (D-009), no attachment by choice, real personalisation, an easy opt-out, and stopping on a reply.
Check a real inbox-placement score with a tool such as mail-tester.com before sending to real people.

## Resumes, explorer and lists (S14, S16)
Resumes live as local files (`storage/resumes/<user>/<id>.pdf` plus an index) behind a four-method storage interface, so S3 or R2 can replace it later.
Each draft uses the default resume, none, or a chosen one. The explorer lets a user filter all founders by sector, stage, city and hiring and shows only
an email status badge; the address appears once a founder is on one of the user's lists, and a list can be drafted in one step.

## The LLM is optional
Groq or Ollama can extract the CV and write drafts; `LLM_PROVIDER=template` (or any failure or a 8 s timeout) falls back to regex extraction and a template. Drafts must be 80-120 words and only use shared facts, with a test for every tone.

## Testing
Unit tests per package (scoring, safe mode, templates, parsers, finder, merge tags and deliverability rules, the slot planner, the dispatcher with SAFE_MODE, storage and resumes, explore filters, admin auth and CSV) and pytest for the scraper (extraction, robots.txt, verification) plus `apps/web/e2e/flow.e2e.ts`: 12 HTTP tests over the running app covering PDF upload, profile save, ranking (including change on profile change), drafting, editing, regeneration, the safe-mode send guard, the tracker and all four screens.

## Trade-offs and next steps
Free and simple over broad: YC only, keyword sector match, manual tracker status, no auth (D-007). Next: curate non-YC startups, add an LLM pass to extract founder backgrounds, run SMTP verification from a host with port 25, move the DB near the users (the database is now in Singapore (D-027), about 0.15-0.2 s per call), deploy.
