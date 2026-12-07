# Methodology

## Approach
Pick people by what you share with them, write a short factual email, send a test only to yourself, and track the conversation. Everything on screen is explainable: each ranked person lists the reasons behind their score.

## Architecture
Turborepo + pnpm monorepo. Next.js 16 web app and four small Hono services (`profile`, `match`, `compose`, `outreach`), each exporting its `app`. `SERVICES_MODE=inprocess` mounts them inside Next route handlers (one deploy); `remote` proxies to each service over HTTP. Contracts are zod schemas in `packages/shared`; services never import each other. Data lives in Neon Postgres via Drizzle.

## Ranking (deterministic, D-005)
Weighted sum, 0-100: same college 30, shared past employer 25, sector match 15, skills fit 10, same city or hometown 10, company hiring 5, founder/C-level title 5. Each matched signal becomes a label ("Both IIT Delhi", "Ex-Razorpay like you"). Sector matching is by keyword (D-026: no embeddings). The scoring is pure code with unit tests.

## Database of startups
Sources are public and used within their terms: the open yc-oss dataset, YC company pages, Wikipedia summaries and each company's own site. Selection criteria (D-016): India HQ, active, early stage, hiring or recently funded. LinkedIn is stored only as a link.
- **Companies:** 154 active, India-HQ companies (plus the non-YC set below) from the open yc-oss dataset (D-024). HQ means the first listed location ends in "India". Each row keeps its YC page as `source_url`.
- **Founders:** 289 active founders read from the public YC company pages (robots.txt allows `/companies/<slug>`; 1 request per second, identifying user agent). LinkedIn is stored only as a link, never scraped (D-011).
- **Backgrounds:** schools and past employers are derived from founder bios by narrow regexes: 76 of 289 founders have a school and 43 have a past employer. Most bios are short or empty, so the college and employer signals fire for few people. Hand curation would raise this.
- **Non-YC startups:** 15 well-known companies and 19 founders (D-028). Names are hand-picked; description, bio and background come only from each Wikipedia summary, which is the `source_url`, and a founder is kept only if their summary mentions the company. About 20 candidates were dropped because no matching page was found. Entrackr was considered and rejected because its terms forbid automated collection (D-029).
- **Not done:** the hand-checked 100-startup curation (D-015, D-016). The data is mostly "YC India, active", not "startups you would want to join".

## Founder emails
`services/scraper-svc` (Python, run locally because SMTP probing needs outbound port 25, D-010) does the work: MX lookup and provider detection, then five address patterns ordered by how often founders use them (`first@` 45%, `first.last` 20%, then `firstlast`, `flast`, `f.last`), an SMTP `RCPT TO` probe (never `DATA`, so nothing is delivered) throttled to 1 probe per domain per 2 s, and a random-address probe to detect catch-all domains. Confidence: valid 90, catch-all with a known company pattern 70, catch-all with a guessed pattern 45, unknown 20, no MX or rejected 0. A 4xx reply never counts as a rejection (greylisting). `scraper verify --people` stages every founder already in the database; results wait in the admin review queue before they replace the stored addresses.

**Measured (7 Dec, port 25 open):** 295 of 307 founders probed, 12 have no MX. 79 `valid` (25.7%), 170 `catch_all` (55.4%), 12 `invalid` (3.9%), 46 `unknown` (15.0%, greylisted or inconclusive). By provider: Google 257, Microsoft 16, other 22. More than half of the domains accept every address, so a probe cannot confirm those; they keep a pattern-based confidence and are the share to send to a paid finder such as Hunter. **Accuracy against published addresses was not measured** (it needs 15-20 founders who publish their own email). Live counts are on `/admin`.

**Cost per 1,000 founders** (estimates from published prices, not measured): DIY about $5 (a VPS with port 25); Hunter only about $25 (Starter, 2,000 credits for $49); DIY then a bulk verifier about $9; hybrid (DIY, then Hunter for the catch-all and unknown share) about $12-15 at the 30-40% unresolved rate assumed, but with 70% unresolved measured here it is closer to $25. Add 2-4 hours of manual curation per 100 founders for background facts.

## Safety
`SAFE_MODE` defaults to on. `resolveRecipient` forces every send to `TEST_RECIPIENT`, refuses to send if it is unset, and never falls back to the founder. A banner shows on every screen, test emails carry a "this would have gone to X" line, and unit tests cover the guard.

## Scraper and admin review
A local Python service (`services/scraper-svc`, uv, FastAPI + Typer) crawls only a company's own pages (`/`, `/about`, `/team`,
`/company`, `/contact`, `/careers`, `/press`; at most 8 pages, 1 request per second per domain, an identifying User-Agent).
**robots.txt is fetched first**: a 4xx means no rules, a 5xx or unreachable means the site is skipped (RFC 9309), and each
disallowed path is logged. It extracts founder names and titles (cards and inline forms), published `@domain` addresses
(visible text, `mailto:`, Cloudflare-protected and "name [at] domain [dot] com" forms), infers the company's address pattern,
then verifies addresses as described below. It writes only to `scrape_jobs` and
`scrape_results`. Nothing reaches `people` or `emails` until an admin approves it in `/admin/review`, where each row shows its source URL.
**Measured:** a crawl of 30 company domains read 25 robots.txt files, skipped 1 unreachable site, and staged 38 founders and 19 published
addresses from 21 domains; verifying those 38 gave 11 valid, 15 catch-all, 0 invalid and 12 unknown. Founder pages are the limit:
many sites list nobody, so crawling complements the YC data rather than replacing it.

## Editor and deliverability
Plain text with merge tags (`{{first_name}}`, `{{company}}`, `{{shared_fact}}`, `{{my_name}}`), a live preview, saved templates and a 3 s autosave.
A rule-based check scores each draft out of 100 before it can be sent: 50-150 words, 2-8 word subject without shouting, at most one link and no
shorteners, no attachment on a first email, no spam words, the first name and a shared fact present, a polite opt-out line, no unfilled tags.
It is advice, not a gate.

## Scheduler and why it avoids spam
Scheduling copies the subject, body and resume path into `send_jobs`. A planner picks the next free slots on the chosen weekdays (default Tue-Thu),
inside a window in the chosen timezone (default 09:30-11:30 IST), under a daily cap (default 20) and 3-8 minutes apart at random. A dispatcher
claims due jobs with `FOR UPDATE SKIP LOCKED`, retries twice with backoff, and sends through the same SAFE_MODE-guarded path as a manual send. A
reply cancels that person's queued jobs. What keeps it out of spam: sending from your own authenticated mailbox, low volume, human-like gaps,
business-hours timing, plain text, no tracking pixels (D-009), no attachment by choice, real personalisation, an easy opt-out, and stopping on a reply.
Check a real inbox-placement score with a tool such as mail-tester.com before sending to real people.

## Resumes, explorer and lists
Resumes live as local files (`storage/resumes/<user>/<id>.pdf` plus an index) behind a four-method storage interface, so S3 or R2 can replace it later.
Each draft uses the default resume, none, or a chosen one. The explorer lets a user filter all founders by sector, stage, city and hiring and shows only
an email status badge; the address appears once a founder is on one of the user's lists, and a list can be drafted in one step.

## No LLM
No model is called anywhere, so there are no API keys and no per-email cost. The CV is read with regexes and a skill list, and the user corrects the profile by hand (every field is editable). Drafts come from a template in three tones that states only facts both sides share, lands at 80-120 words, and is edited by the user; the deliverability check then scores it. Ranking is a weighted sum with a reason per signal. We tried a 0.5B model in the browser: it was a 786 MB download, ignored the facts, invented a name and overran the word limit, so it was dropped.

## Testing
Unit tests per package (scoring, safe mode, templates, parsers, merge tags and deliverability rules, the slot planner, the dispatcher with SAFE_MODE, storage and resumes, explore filters, admin auth and CSV) and pytest for the scraper (extraction, robots.txt, verification) plus `apps/web/e2e/flow.e2e.ts`: 12 HTTP tests over the running app covering PDF upload, profile save, ranking (including change on profile change), drafting, editing, regeneration, the safe-mode send guard, the tracker and all four screens.

## Trade-offs and next steps
Free and simple over broad: YC only, keyword sector match, manual tracker status, no auth (D-007). Next: curate non-YC startups, measure address accuracy against published emails, move the database near the users, deploy.
