#!/bin/bash
# One machine, three processes: the app, the scraper (localhost only) and the scheduled-send worker.
# If any of them stops, the machine exits and Fly restarts it.
mkdir -p "$STORAGE_DIR"

# The admin account: created, or its password reset, from the environment on every start.
if [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ]; then
  pnpm --filter @proofr/db create-admin || echo "could not create the admin account"
fi

services/scraper-svc/.venv/bin/scraper serve &
APP_URL=http://127.0.0.1:3000 node tools/dispatch-watch.mjs &
pnpm --filter @proofr/web exec next start -H 0.0.0.0 -p 3000 &

wait -n
exit 1
