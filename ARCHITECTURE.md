# Architecture

## Shape: microservices in a monorepo, with a single-deploy fallback

Turborepo + pnpm workspaces. The web app is Next.js. Each backend service is a small
app with its own `package.json`, its own port and its own zod contract.

Each service exports its Hono `app`, so it runs in one of two modes (`SERVICES_MODE`):

- `remote`: each service runs as its own process or Vercel project, and the web app calls it over HTTP.
- `inprocess`: the web app mounts each service's `app` under `/api/<svc>/*` through a Next.js
  route handler (`hono/vercel`'s `handle`). Same code, one deploy.

Boundaries stay real (separate packages, HTTP contracts), but the demo can't be blocked by
four deploys. See D-002.

```
coldmail/
├─ apps/
│  └─ web/                    Next.js 15 App Router · Tailwind · shadcn/ui
│     ├─ app/(flow)/onboarding    1. Add your background
│     ├─ app/(flow)/people        2. Ranked list + 3. profile drawer
│     ├─ app/(flow)/review        4. Review and send drafts
│     ├─ app/(flow)/tracker       5. Outreach board
│     ├─ app/api/[svc]/[...path]/route.ts   mounts services in inprocess mode
│     └─ lib/clients.ts       typed fetch clients for each service
├─ services/
│  ├─ profile-svc/            CV parse + fact extraction          :4001
│  ├─ match-svc/              ranking + reasons + people/company  :4002
│  ├─ compose-svc/            email drafting (LLM + template)     :4003
│  ├─ outreach-svc/           safe-mode send, scheduler, tracking :4004
│  └─ scraper-svc/            Python: crawl + verify, staging only :4005 (local)
├─ packages/
│  ├─ shared/                 zod schemas = API contracts, shared types
│  ├─ db/                     Drizzle schema, migrations, client
│  ├─ storage/                local files: resume library (STORAGE_DIR)
│  ├─ llm/                    provider switch: groq | ollama | template
│  └─ config/                 eslint, tsconfig
├─ tools/
│  ├─ data-pipeline/          yc-oss ingest, curation import, tag normalisation, seed
│  └─ email-finder/           LOCAL CLI: patterns → MX → SMTP → catch-all → DB
├─ data/                      curated CSVs (companies.csv, founders.csv), results
└─ docs/                      methodology doc, screenshots
```

## Data flow

```
CV PDF ──► profile-svc ──► user_profile (facts, editable)
                               │
                               ▼
companies + people (seeded) ──► match-svc ──► ranked list with reasons
                                                  │
                                                  ▼
                               compose-svc ──► drafts (subject, body, facts_used)
                                                  │  user edits
                                                  ▼
                               outreach-svc ──► SAFE_MODE send to TEST_RECIPIENT
                                                  │
                                                  ▼
                                            outreach_events ──► tracker board
```

## API contracts (zod schemas in `packages/shared`)

### profile-svc

| Method | Path               | Body                                                         | Returns       |
| ------ | ------------------ | ------------------------------------------------------------ | ------------- |
| POST   | `/profile/parse`   | multipart `file` (PDF ≤ 5 MB)                                | `{ text }`    |
| POST   | `/profile/extract` | `{ text, answers: { hometown, interests[], targetRoles[], sectors[] } }` | `UserProfile` |
| GET    | `/profile`         | —                                                            | `UserProfile` |
| PUT    | `/profile`         | `UserProfile`                                                | `UserProfile` |

`UserProfile = { name, email?, education: {school, degree?, year?}[], companies: {name, role?}[], skills[], interests[], hometown?, city?, targetRoles[], sectors[] }`

### match-svc

| Method | Path          | Body                                                         | Returns                                                    |
| ------ | ------------- | ------------------------------------------------------------ | ---------------------------------------------------------- |
| POST   | `/match/rank` | `{ filters?: { sector?, stage?, city?, hiringOnly? }, limit? }` | `RankedPerson[]`                                           |
| GET    | `/people/:id` | —                                                            | `PersonDetail` (person + company + email status + sources) |

`RankedPerson = { personId, name, title, company, stage, score: 0–100, reasons: { kind, label, weight }[] }`

**Scoring (deterministic, weights in config):**

| Signal                                                       | Weight |
| ------------------------------------------------------------ | ------ |
| Same college                                                 | 30     |
| Shared past employer                                         | 25     |
| Sector matches the user's interests (tag overlap + synonym map, e.g. "payments" → fintech) | 15     |
| Skills overlap with the company's description or stack       | 10     |
| Same city or hometown                                        | 10     |
| Company is hiring                                            | 5      |
| Founder or CXO title                                         | 5      |

Each matched signal becomes a reason label, such as "Both IIT Delhi" or "Ex-Razorpay like you".

### compose-svc

| Method | Path             | Body                                             | Returns                                    |
| ------ | ---------------- | ------------------------------------------------ | ------------------------------------------ |
| POST   | `/compose/draft` | `{ personId, tone?: 'warm'\|'direct'\|'brief' }` | `Draft { id, subject, body, factsUsed[] }` |
| POST   | `/compose/batch` | `{ personIds[] }`                                | `Draft[]`                                  |
| PUT    | `/drafts/:id`    | `{ subject, body }`                              | `Draft`                                    |

Rules: 80–120 words. Use only facts from `factsUsed`, never invent any. One clear ask
(a 15-minute call or a role). Fall back to a template if the LLM fails or times out (8 s).

### outreach-svc

| Method | Path                  | Body                              | Returns                                                      |
| ------ | --------------------- | --------------------------------- | ------------------------------------------------------------ |
| POST   | `/outreach/send`      | `{ draftId }`                     | `{ status, deliveredTo, previewUrl? }`. `deliveredTo` is always `TEST_RECIPIENT` while SAFE_MODE is on. |
| GET    | `/outreach/board`     | —                                 | `{ [status]: BoardCard[] }`                                  |
| PATCH  | `/outreach/:personId` | `{ status?, note?, followUpAt? }` | `BoardCard`                                                  |

Statuses: `drafted → sent → replied → meeting → closed | no_reply`

## Data model (Drizzle, Postgres)

- `companies(id, name, domain, website, one_liner, sector, stage, batch, city, team_size, is_hiring, tags text[], source, source_url)`
- `people(id, company_id, name, title, education jsonb, past_companies jsonb, location, bio, linkedin_url, source_urls text[])`
- `emails(id, person_id, address, pattern, status enum(valid,catch_all,invalid,unknown), method, confidence int, mx_provider, checked_at)`
- `user_profile(id, data jsonb, cv_text, updated_at)`. Single user, no auth (D-007).
- Drafts are **not** in Postgres: they're JSON files in local storage (D-025, see PHASE2.md §7).
- `outreach_events(id, person_id, draft_id, type, status, note, follow_up_at, created_at)`

## Env vars (`.env.example`, values empty)

```
DATABASE_URL=                    # Neon pooled connection string (sslmode=require)
STORAGE_DIR=./storage            # local resumes + drafts, gitignored
SERVICES_MODE=inprocess          # inprocess | remote
PROFILE_SVC_URL=http://localhost:4001
MATCH_SVC_URL=http://localhost:4002
COMPOSE_SVC_URL=http://localhost:4003
OUTREACH_SVC_URL=http://localhost:4004
LLM_PROVIDER=groq                # groq | ollama | template
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
SAFE_MODE=true
TEST_RECIPIENT=
MAIL_TRANSPORT=ethereal          # ethereal | gmail
GMAIL_USER=
GMAIL_APP_PASSWORD=
```

## Added in Phase 2

| Service | Endpoints |
|---|---|
| profile-svc | `GET/POST /resumes`, `PUT /resumes/:id/default`, `DELETE /resumes/:id` |
| match-svc | `GET /explore?q&sector&stage&city&hiring&page`, `GET/POST /lists`, `GET/DELETE /lists/:id`, `POST /lists/:id/members`, `DELETE /lists/:id/members/:personId` |
| compose-svc | `GET/POST /templates`, `DELETE /templates/:id`; drafts also carry `resumeId` |
| outreach-svc | `GET/PUT /outreach/settings`, `GET/POST /outreach/schedule`, `DELETE /outreach/schedule/:id`, `POST /outreach/dispatch` (`x-cron-secret`) |
| scraper-svc | `POST /jobs`, `GET /jobs/:id`, `GET /health` |
| web (admin, cookie-gated by `proxy.ts`) | `/admin`, `/admin/review`, `/admin/data`; `/api/admin/{login,logout,review,data/:table,scraper/*}`; `/api/dispatch` ("Send due now") |

New tables: `scrape_jobs`, `scrape_results` (staging), `templates`, `send_jobs`, `sending_settings`, `lists`, `list_members`; `drafts.resume_id`.
New env vars: `CRON_SECRET`, `ADMIN_PASSWORD`, `SCRAPER_SVC_URL`, `STORAGE_DIR`.
