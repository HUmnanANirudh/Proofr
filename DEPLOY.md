# Deploying Proofr with Docker

One image runs everything: the web app (user pages and `/admin`), the Python scraper (listening on
localhost only) and the worker that sends scheduled emails. The database stays on Neon.

## 1. Configure

Copy `.env.example` to `.env` on the server and fill in:

| Variable | Notes |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | From Neon. The unpooled URL is used for migrations |
| `TEST_RECIPIENT` | Your own address. While safe mode is on, every email goes here |
| `SESSION_SECRET` | Long and random (`openssl rand -hex 32`). **Required**: without it nobody can log in or sign up |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The one admin account. It is created, or its password reset, every time the container starts. Use a long password |
| `INSECURE_COOKIES` | Leave unset. Set `true` only to try the container over plain `http://localhost`; browsers drop login cookies on http otherwise |
| `CRON_SECRET` | Long and random. **Required**: the send worker exits without it, and the container stops |
| `SAFE_MODE` | Leave unset or `true`. Real sends to founders are a separate, deliberate step |
| `MAIL_TRANSPORT` | `ethereal` (fake inbox) while testing; `gmail` with `GMAIL_USER` and `GMAIL_APP_PASSWORD` |

Generate secrets with `openssl rand -hex 24`. Never commit `.env`.

## 2. Build, migrate, run

```bash
docker compose build
docker compose run --rm app pnpm --filter @proofr/db exec tsx src/migrate.ts   # first time, and after schema changes (0007 adds accounts)
docker compose up -d
docker compose logs -f app
```

A healthy log shows `Ready in …ms` from Next, `Uvicorn running on http://127.0.0.1:4005` and
`dispatching to http://127.0.0.1:3000`. The app is on port 3000.

## 3. Put HTTPS in front

The container speaks plain HTTP. Put a reverse proxy such as Caddy in front for HTTPS. Login cookies
are marked secure, so over plain `http://` (other than a local test with `INSECURE_COOKIES=true`)
nobody can stay logged in.

Signup is open: anyone who can reach the site can create an account, and each account sees only its
own profile, drafts, schedule and conversations. Email verification and password reset are not built.
To keep strangers out, restrict access in the proxy or with Cloudflare Access or Tailscale. Keep
`SAFE_MODE` on, so nothing reaches a real founder.

## 4. Accounts, admin and the scraper

- **People:** open the site, choose "Start with your CV", and sign up with an email and password.
- **The admin:** set `ADMIN_EMAIL` and `ADMIN_PASSWORD` and start the container; it creates the
  account. Log in on the normal `/login` page, then open `/admin` (an "Admin" link shows in the header).
  To change the password, change `ADMIN_PASSWORD` and restart. Without Docker, run
  `pnpm create-admin you@example.com 'a long password'`.
- **The scraper:** in `/admin`, Data operations starts crawl and verify jobs. It runs inside the
  same container, so no extra setup is needed. Port 25, which email verification uses, is blocked by
  many hosts. If yours blocks it, run the scraper on your own computer against the same database
  (`cd services/scraper-svc && uv run scraper serve`).

## 5. Operate

- Update: `git pull && docker compose build && docker compose up -d` (run the migrate step first if the schema changed).
- Back up the `proofr_data` volume. It holds the uploaded resumes.
- Logs: `docker compose logs -f app`. Restart: `docker compose restart app`.
- The container stops if any of its three processes exits, and Docker restarts it.
