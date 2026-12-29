# syntax=docker/dockerfile:1.7

FROM node:24-bookworm-slim AS base

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS dependencies

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

FROM dependencies AS builder

COPY . .
ENV NODE_ENV=production \
    DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
    BETTER_AUTH_URL=http://localhost:3000 \
    BETTER_AUTH_SECRET=build-only-placeholder-that-is-never-used-at-runtime
RUN npm run build

FROM dependencies AS migrator
COPY tsconfig.json ./
COPY src/lib/prisma.ts ./src/lib/prisma.ts
COPY src/lib/profile-images ./src/lib/profile-images
COPY src/lib/student-profile/profile-image-validation.ts ./src/lib/student-profile/profile-image-validation.ts
COPY scripts/backfill-profile-images.ts ./scripts/backfill-profile-images.ts

COPY scripts/prod-db-empty.mjs scripts/migration-plan.mjs ./scripts/
ENV NODE_ENV=production
USER node
CMD ["npm", "run", "db:deploy"]

FROM node:24-bookworm-slim AS runner

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

WORKDIR /app

RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

COPY --chown=nextjs:nodejs scripts/ai-worker.mjs ./scripts/ai-worker.mjs
COPY --chown=nextjs:nodejs scripts/ai-worker-health.mjs ./scripts/ai-worker-health.mjs

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
