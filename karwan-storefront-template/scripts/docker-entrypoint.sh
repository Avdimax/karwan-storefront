#!/bin/sh
# Container entrypoint.
#   docker-entrypoint.sh [start]   check env -> prisma migrate deploy -> node server.js   (default)
#   docker-entrypoint.sh migrate   check DATABASE_URL -> prisma migrate deploy -> exit      (release step)
#
# SKIP_MIGRATIONS=1 (or "true") makes `start` skip the migrate step, for hosts that run
# migrations as a separate release/pre-deploy command. Concurrent starts are safe: prisma takes
# a Postgres advisory lock while migrating.
set -eu

# No update-check / telemetry network calls from the Prisma CLI.
export PRISMA_HIDE_UPDATE_MESSAGE=1 CHECKPOINT_DISABLE=1

APP_DIR="${APP_DIR:-/app}"
PRISMA_BIN="${PRISMA_BIN:-/opt/prisma-cli/node_modules/prisma/build/index.js}"
MODE="${1:-start}"

migrate() {
  echo "[entrypoint] applying database migrations (prisma migrate deploy)"
  if ! node "$PRISMA_BIN" migrate deploy --schema "$APP_DIR/prisma/schema.prisma"; then
    echo "[entrypoint] FATAL: prisma migrate deploy failed (database unreachable, wrong credentials, or a migration error). Not starting the server." >&2
    exit 1
  fi
}

case "$MODE" in
  migrate)
    node "$APP_DIR/scripts/check-env.mjs" --db-only
    migrate
    echo "[entrypoint] migrations done"
    ;;
  start)
    node "$APP_DIR/scripts/check-env.mjs"
    case "${SKIP_MIGRATIONS:-}" in
      1|true|TRUE|yes) echo "[entrypoint] SKIP_MIGRATIONS set: not running migrations" ;;
      *) migrate ;;
    esac
    # Container runtimes (Docker, Kubernetes) overwrite HOSTNAME with the container/pod name, which would
    # make Next bind to that name only. Bind address is controlled by BIND_HOST instead (default all interfaces).
    export HOSTNAME="${BIND_HOST:-0.0.0.0}"
    export PORT="${PORT:-3000}"
    echo "[entrypoint] starting server on $HOSTNAME:$PORT"
    cd "${SERVER_DIR:-$APP_DIR}"
    exec node server.js
    ;;
  *)
    # Anything else (e.g. `sh`, `node -v`) runs as-is for debugging.
    exec "$@"
    ;;
esac
