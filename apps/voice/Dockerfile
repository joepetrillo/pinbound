# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS base
COPY --from=oven/bun:1.4.5-slim /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app

# Copy workspace manifests first for layer caching
COPY package.json bun.lock ./
COPY apps/voice/package.json apps/voice/package.json
COPY packages/agent/package.json packages/agent/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN bun install --frozen-lockfile --filter @pinbound/voice --filter @pinbound/agent --filter @pinbound/db --filter @pinbound/shared

# Copy source code for voice worker and shared workspace packages
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY packages/db packages/db
COPY packages/agent packages/agent
COPY apps/voice apps/voice

ENV NODE_ENV=production

CMD ["node", "apps/voice/src/main.ts", "start"]
