# Deploying Proofr with Docker

One image runs everything: the web app (user pages and `/admin`), the Python scraper (listening on
localhost only) and the worker that sends scheduled emails. The database stays on Neon.

## 1. Configure

Copy `.env.example` to `.env` on the server and fill in:

| Variable | Notes |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | From Neon. The unpooled URL is used for migrations |
| `TEST_RECIPIENT` | Your own address. While safe mode is on, every email goes here |
| `ADMIN_PASSWORD` | Long and random. Without it the admin panel stays closed |
| `CRON_SECRET` | Long and random. **Required**: the send worker exits without it, and the container stops |
| `SAFE_MODE` | Leave unset or `true`. Real sends to founders are a separate, deliberate step |
| `MAIL_TRANSPORT` | `ethereal` (fake inbox) while testing; `gmail` with `GMAIL_USER` and `GMAIL_APP_PASSWORD` |

Generate secrets with `openssl rand -hex 24`. Never commit `.env`.

## 2. Build, migrate, run

```bash
docker compose build
docker compose run --rm app pnpm --filter @proofr/db exec tsx src/migrate.ts   # first time, and after schema changes
docker compose up -d
docker compose logs -f app
```

A healthy log shows `Ready in …ms` from Next, `Uvicorn running on http://127.0.0.1:4005` and
`dispatching to http://127.0.0.1:3000`. The app is on port 3000.

## 3. Put HTTPS and a gate in front

The container speaks plain HTTP and the user pages have **no login** (everyone shares one demo
profile). Do not expose port 3000 directly. Put a reverse proxy such as Caddy in front for HTTPS, and
restrict access (Cloudflare Access, Tailscale, or basic auth in the proxy). Only the admin panel has its own password.

## 4. Admin and the scraper

Open `/admin`, log in with `ADMIN_PASSWORD`, and use Data operations to start crawl and verify jobs.
The scraper runs inside the same container, so no extra setup is needed. Port 25, which email
verification uses, is blocked by many hosts. If yours blocks it, run the scraper on your own computer
against the same database (`cd services/scraper-svc && uv run scraper serve`).

## 5. Operate

- Update: `git pull && docker compose build && docker compose up -d` (run the migrate step first if the schema changed).
- Back up the `proofr_data` volume. It holds the uploaded resumes.
- Logs: `docker compose logs -f app`. Restart: `docker compose restart app`.
- The container stops if any of its three processes exits, and Docker restarts it.
