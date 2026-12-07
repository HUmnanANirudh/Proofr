FROM node:22-bookworm-slim
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1 UV_LINK_MODE=copy
RUN corepack enable
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app

# Dependencies first, so code changes reuse the cached layers.
COPY . .
RUN pnpm install --frozen-lockfile
RUN uv sync --project services/scraper-svc --frozen --no-dev
RUN pnpm --filter @proofr/web build

ENV NODE_ENV=production
EXPOSE 3000
CMD ["bash", "docker/start.sh"]
