#!/bin/sh
# One machine, three processes: the app, the scraper (localhost only) and the scheduled-send worker.
# If any of them stops, the machine exits and Fly restarts it.
mkdir -p "$STORAGE_DIR"

uv run --project services/scraper-svc --no-dev scraper serve &
APP_URL=http://127.0.0.1:3000 node tools/dispatch-watch.mjs &
pnpm --filter @proofr/web exec next start -H 0.0.0.0 -p 3000 &

wait -n
exit 1
