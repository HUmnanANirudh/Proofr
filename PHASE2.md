# Phase 2: features beyond the core flow

> **Mon 7 Dec update:** database is **Neon Postgres**; resumes and drafts are stored **locally** (D-025, §7).

Added Mon 7 Dec, 08:30 IST. About 8.5 hours to submission-ready (17:00).
**Rule: the core flow (S0–S8) must work end to end before any Phase 2 stage starts.**
Phase 2 is S11–S16. S9 (polish) and S10 (docs + video) move to the end.

## What's added and why

| Feature | Side | Why it matters for the evaluation |
|---|---|---|
| Python scraper + email finder service | Admin | Directly scores "Data and founder emails". **Replaces S3** if S3 isn't done. |
| Admin panel (scrape jobs, review/approve, DB browser) | Admin | Shows a real data-ops workflow, with a human approving data before users see it |
| Mail editor with templates, merge tags and a deliverability check | User | The core of review-and-send, made stronger |
| Scheduler with send windows, daily caps and jitter | User | Lands in the inbox, not spam; a product-thinking point |
| Saved drafts + resume library | User | Users keep their work between sessions |
| Database explorer + saved lists | User | Users browse the startup pool themselves, not only the ranking |

---

## 1. Python scraper service — `services/scraper-svc` (S11)

**Stack:** Python 3.12, FastAPI, httpx, selectolax, dnspython, smtplib, `urllib.robotparser`,
psycopg, Typer for the CLI, uv for the environment. **Runs locally** (needs port 25, D-010/D-014).

**Two entry points, same code:**
- CLI: `uv run scraper crawl --domains data/domains.txt`, `uv run scraper verify --pending`, `uv run scraper ingest-yc`
- API (called by the admin panel through `SCRAPER_SVC_URL`):

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/jobs` | `{ type: 'ingest_yc'\|'crawl'\|'verify', domains?[] }` | `{ jobId }` |
| GET | `/jobs/:id` | — | `{ status, progress, stats, log[] }` |
| GET | `/health` | — | `{ ok, port25: bool }` |

**Crawl pipeline (per domain):**
1. Fetch `robots.txt`. Skip any path it disallows. User-Agent: `ColdmailResearchBot/0.1 (+contact email)`.
2. Fetch only the company's own pages: `/`, `/about`, `/team`, `/company`, `/contact`, `/careers`, `/press`. Max 8 pages, 1 request/second per domain.
3. Extract: founder names + titles (heuristics around "Founder", "Co-founder", "CEO", "CTO", with the LLM as an optional cleanup step), any `@domain` emails (regex, plus decoding `mailto:` links and simple obfuscation like "name [at] domain").
4. Infer the company's email pattern from any found addresses.
5. Write results to **staging tables** (`scrape_results`), never straight into `people`/`emails`.

**Verify pipeline:** exactly the method in DATA_AND_EMAILS.md §2 (MX → candidates → RCPT probe → catch-all → confidence).

**Never:** LinkedIn, Google search results pages, GitHub commit emails, or any site whose robots.txt or terms disallow it.

## 2. Admin panel — `apps/web/app/admin` (S15)

Gated by `ADMIN_PASSWORD` (env) → signed httpOnly cookie, checked in middleware (D-018).
- **Jobs:** start ingest/crawl/verify, live progress (poll `/jobs/:id` every 2 s), log tail. If the scraper is offline, show "Scraper offline. Run `uv run scraper serve` locally."
- **Review queue:** scraped founders and emails with their source URLs. Approve → upsert into `people`/`emails`; reject → mark it.
- **Database browser:** companies, people and emails tables with search, filters, inline edit, CSV export.
- **Stats:** counts, % verified, email status by provider (reuse the email-report numbers).

## 3. Mail editor + templates + deliverability check (S12)

- Editor: **plain text first** with light formatting (bold, link) using TipTap (MIT). Sent as multipart text + simple HTML (D-019).
- Merge tags: `{{first_name}}`, `{{company}}`, `{{shared_fact}}`, `{{my_name}}`. Live preview with real values.
- Templates: save, load and duplicate. The AI draft can start from a template.
- **Deliverability check** (rule-based, shown as a score and fixes before sending):
  - length 50–150 words; subject 2–8 words, no all-caps or "!!!"
  - at most 1 link, no URL shorteners, no attachment in the first email (link the resume instead, D-021)
  - a spam-word list ("free", "guarantee", "urgent", "act now", ...)
  - personalisation present (at least one shared fact and the first name)
  - a polite opt-out line ("If this isn't relevant, just tell me and I won't follow up")
- Drafts autosave every 3 s (`drafts.status = draft`).

## 4. Scheduler (S13)

**Settings per user** (`sending_settings`): timezone (default Asia/Kolkata), send days (default Tue–Thu),
window (default 09:30–11:30 recipient time), daily cap (default 20; 10 while a new inbox warms up),
gap between sends 3–8 min, random.

**Flow:**
1. "Schedule" on one draft or many → for each, compute the next free slot inside the window,
   respecting the cap and the random gap → insert into `send_jobs` (`queued`, `scheduled_at`).
2. The user can pick an exact time instead, still checked against the cap.
3. **Dispatcher** `POST /outreach/dispatch` (protected by `CRON_SECRET`): claim due jobs with
   `FOR UPDATE SKIP LOCKED`, send through the existing safe-mode path, mark `sent`/`failed`, retry
   up to 2 times with backoff, log `outreach_events`.
4. **Trigger:** a local worker, `pnpm dispatch:watch`, calls the dispatcher every 30 s (D-020). In the UI: a "Send due now" button for the demo.
5. Stop rule: if a person's status becomes `replied`, cancel their queued follow-ups.

**Why this keeps you out of spam** (put this in the methodology doc): sending from your own
authenticated mailbox (Gmail/Workspace already has SPF/DKIM), low daily volume, human-like gaps,
business-hours timing, plain text, no tracking pixels, no attachments on first contact, real
personalisation, an easy opt-out, and stopping when someone replies. Test with a free inbox-placement
checker such as mail-tester.com before the demo.

SAFE_MODE still applies: scheduled sends go to `TEST_RECIPIENT`.

## 5. Resume library (S14)

Stored locally through `packages/storage` (D-025): `storage/resumes/<userId>/<resumeId>.pdf` plus an
`index.json` with label, default flag and upload time. Upload several, name them, set a default. A draft
references `resumeId`. On send: the PDF is attached by default (D-021); a hosted link replaces attaching
is opt-in (D-021). The onboarding CV upload saves into this library too.

## 6. Database explorer + lists (S16)

User-facing read-only view of companies and founders: search, filter by sector/stage/city/hiring,
email status badge (no raw address until the user adds the person to a list). "Add to list" → saved
lists → "Draft emails for this list".

## Users without full auth (D-018)

Every user-owned table gets `user_id`, defaulting to a seeded demo user. Admin is gated by env
password. Adding Auth.js later is a drop-in change: no schema rework.

## Schema additions

```
users(id, email, name, role enum(user,admin), created_at)
templates(id, user_id, name, subject, body, created_at)
send_jobs(id, user_id, draft_id, person_id, subject, body, resume_path, scheduled_at, status enum(queued,sending,sent,failed,cancelled), attempts, last_error, sent_at)
sending_settings(user_id PK, timezone, days int[], window_start, window_end, daily_cap, min_gap_s, max_gap_s)
lists(id, user_id, name) · list_members(list_id, person_id)
scrape_jobs(id, type, input jsonb, status, progress, stats jsonb, log text[], started_at, finished_at)
scrape_results(id, job_id, company_domain, person_name, title, email, email_status, confidence, source_url, review enum(pending,approved,rejected))
```

## New env vars

```
SCRAPER_SVC_URL=http://localhost:4005
ADMIN_PASSWORD=
CRON_SECRET=
STORAGE_DIR=./storage
```

## 7. Local storage — `packages/storage` (D-025)

```
storage/                         # STORAGE_DIR, in .gitignore
├─ resumes/<userId>/
│  ├─ index.json                 [{ id, label, filename, isDefault, uploadedAt, bytes }]
│  └─ <resumeId>.pdf
└─ drafts/<userId>/
   └─ <draftId>.json             { id, personId, subject, body, factsUsed, tone, templateId?,
                                   resumeId?, status: draft|scheduled|sent|cancelled, updatedAt }
```

- Interface: `put(key, data)`, `get(key)`, `list(prefix)`, `delete(key)`; a local-disk implementation only.
- Writes are atomic (write to `*.tmp`, then rename) so an autosave can't corrupt a draft.
- Validate every draft with the zod `Draft` schema on read and write.
- PDFs only, max 5 MB; filenames are generated ids, never the user's filename (no path traversal).
- compose-svc and outreach-svc read/write drafts through this package; the web app never touches the disk directly.
- When a draft is scheduled, its content is copied into `send_jobs` (Neon) and the file's status becomes `scheduled`.