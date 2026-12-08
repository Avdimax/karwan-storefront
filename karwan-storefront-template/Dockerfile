# syntax=docker/dockerfile:1
#
# KARWAN storefront: multi-stage image built on Next.js `output: "standalone"`.
#
#   docker build -t karwan --build-arg NEXT_PUBLIC_SITE_URL=https://karwan.example --build-arg GIT_SHA=$(git rev-parse --short HEAD) .
#   docker run --rm -p 3000:3000 --env-file .env.production karwan            # migrate + start
#   docker run --rm --env-file .env.production karwan migrate                 # migrate only, then exit
#
# Build needs: network (npm registry, Prisma engine download, and fonts.googleapis.com / fonts.gstatic.com:
# src/app/layout.tsx uses next/font/google, which downloads the fonts at BUILD time; they are self-hosted
# afterwards) and roughly 2 GB RAM. It does NOT need a database: pages that query the DB at build time
# (sitemap) catch the error and fall back (prisma logs a few harmless errors).
# NEXT_PUBLIC_SITE_URL is baked into the build (canonical URLs, sitemap, robots, JSON-LD): pass it as a build arg.
# See docs/LAUNCH-CHECKLIST.md for runtime configuration.

ARG NODE_VERSION=22

# ---------- base: Node + OpenSSL (Prisma's query engine needs libssl; bookworm-slim does not ship it) ----------
FROM node:${NODE_VERSION}-bookworm-slim AS base
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# ---------- deps: exact lockfile install ----------
FROM base AS deps
WORKDIR /app
# Optional mirrors for hosts where registry.npmjs.org / binaries.prisma.sh are slow or blocked:
#   --build-arg NPM_REGISTRY=https://...   --build-arg PRISMA_ENGINES_MIRROR=https://...
ARG NPM_REGISTRY
ARG PRISMA_ENGINES_MIRROR
RUN if [ -n "$NPM_REGISTRY" ]; then npm config set registry "$NPM_REGISTRY"; fi
COPY package.json package-lock.json ./
# Also downloads the Prisma schema-engine binary for this platform (used by `prisma migrate deploy`).
RUN npm ci --no-audit --no-fund

# ---------- build: prisma generate + next build ----------
FROM deps AS build
WORKDIR /app
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npx prisma generate
# An empty NEXT_PUBLIC_SITE_URL would be read as "" (not unset) and break `new URL()`: unset it unless given.
RUN if [ -z "$NEXT_PUBLIC_SITE_URL" ]; then \
      unset NEXT_PUBLIC_SITE_URL; \
      echo "WARNING: NEXT_PUBLIC_SITE_URL build arg not set: canonical URLs/sitemap will point at http://localhost:3000"; \
    fi; \
    npm run build
# `npm run build` = `next build` + copy .next/static and public/ into .next/standalone (portable, no `cp -r`).
# Prisma CLI + its dependency closure, copied from node_modules (the standalone output only has @prisma/client).
RUN node scripts/copy-prisma-cli.mjs /opt/prisma-cli

# ---------- runtime ----------
FROM base AS runner
ARG GIT_SHA
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    GIT_SHA=${GIT_SHA} \
    PRISMA_HIDE_UPDATE_MESSAGE=1 \
    CHECKPOINT_DISABLE=1
RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs --home-dir /app --shell /usr/sbin/nologin nextjs
WORKDIR /app

# Standalone server (server.js, traced node_modules incl. @prisma/client + query engine, .next/server)
# + .next/static + public/ (already merged in by `npm run build`).
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
# Schema + migrations for `prisma migrate deploy`; entrypoint + env check.
COPY --from=build --chown=nextjs:nodejs /app/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=build --chown=nextjs:nodejs /app/prisma/migrations ./prisma/migrations
COPY --from=build --chown=nextjs:nodejs /app/src/lib/check-env.mjs ./scripts/check-env.mjs
COPY --from=build --chown=nextjs:nodejs /app/scripts/docker-entrypoint.sh ./scripts/docker-entrypoint.sh
COPY --from=build --chown=nextjs:nodejs /opt/prisma-cli /opt/prisma-cli
# Next writes optimised images / ISR output here at runtime.
RUN chmod +x /app/scripts/docker-entrypoint.sh && mkdir -p /app/.next/cache && chown nextjs:nodejs /app/.next/cache

USER nextjs
EXPOSE 3000

# start-period covers the migration step on first boot.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health',{signal:AbortSignal.timeout(4000)}).then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"

ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]
CMD ["start"]
