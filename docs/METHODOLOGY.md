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
Pipeline: MX lookup and provider detection (Google 246, Microsoft 15, other 17, no MX 10 of 288) -> five pattern candidates ordered by how often founders use them -> SMTP `RCPT TO` probe (never `DATA`) with a random-address catch-all check, throttled to 1 probe per domain per 2 s -> confidence score.

**Measured result: 0 addresses verified.** Outbound port 25 is blocked from the development machine (D-014 settled: it cannot run here), so every address is `unknown` with a confidence from pattern frequency alone (at most 20), and 10 domains with no MX are `invalid`. The probe code and its tests exist; it has not been run against real servers. **Ground-truth accuracy was not measured**: `--ground-truth data/ground_truth.csv` is implemented but needs the 15-20 publicly published founder emails, which are a manual task. Run the finder from a host with port 25 open to get real valid / catch-all numbers.

Cost per 1,000 founders (estimates from published prices, not measured): DIY about $5 (a VPS with port 25), Hunter only about $25, hybrid (DIY, then Hunter for the catch-all and unknown share) about $12-15, to be re-estimated from the measured catch-all rate.

## Safety
`SAFE_MODE` defaults to on. `resolveRecipient` forces every send to `TEST_RECIPIENT`, refuses to send if it is unset, and never falls back to the founder. A banner shows on every screen, test emails carry a "this would have gone to X" line, and unit tests cover the guard.

## The LLM is optional
Groq or Ollama can extract the CV and write drafts; `LLM_PROVIDER=template` (or any failure or a 8 s timeout) falls back to regex extraction and a template. Drafts must be 80-120 words and only use shared facts, with a test for every tone.

## Testing
Unit tests per package (scoring, safe mode, templates, parsers, finder) plus `apps/web/e2e/flow.e2e.ts`: 12 HTTP tests over the running app covering PDF upload, profile save, ranking (including change on profile change), drafting, editing, regeneration, the safe-mode send guard, the tracker and all four screens.

## Trade-offs and next steps
Free and simple over broad: YC only, keyword sector match, manual tracker status, no auth (D-007). Next: curate non-YC startups, add an LLM pass to extract founder backgrounds, run SMTP verification from a host with port 25, move the DB near the users (the database is now in Singapore (D-027), about 0.15-0.2 s per call), deploy.
