#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

export PORT="${PORT:-3000}"
export MCP_PORT="${MCP_PORT:-8787}"
export API_AUTH_TOKEN_MCP="${API_AUTH_TOKEN_MCP:-local-dev-api-mcp-token-not-for-nas}"
export API_AUTH_TOKEN_WEB="${API_AUTH_TOKEN_WEB:-local-dev-api-web-token-not-for-nas}"
export API_ALLOW_DEV_TOKEN="${API_ALLOW_DEV_TOKEN:-1}"
export MCP_AUTH_TOKEN="${MCP_AUTH_TOKEN:-local-dev-token-not-for-nas}"
export MCP_ALLOW_DEV_TOKEN="${MCP_ALLOW_DEV_TOKEN:-1}"
export MIGRATIONS_DIR="${MIGRATIONS_DIR:-$(pwd)/db/migrations}"
export SEED_FILE="${SEED_FILE:-$(pwd)/db/seed.sql}"

cleanup() {
  local code=$?
  trap - INT TERM EXIT
  kill 0 2>/dev/null || true
  wait 2>/dev/null || true
  exit "$code"
}
trap cleanup INT TERM EXIT

PNPM="${PNPM:-corepack pnpm}"
pnpm_version="$($PNPM --version)"
case "$pnpm_version" in
  12.*) ;;
  *)
    echo "Expected pnpm 12.x (got ${pnpm_version}). Run 'corepack enable' or 'make dev'." >&2
    exit 1
    ;;
esac

if [[ ! -e apps/web/node_modules/vite/bin/vite.js ]]; then
  echo "Dependencies look out of date — running make install..."
  $PNPM install --frozen-lockfile
fi

echo "Building @cookbook/shared..."
$PNPM --filter @cookbook/shared build

if [[ -n "${DATABASE_URL:-}" && -n "${MIGRATOR_DATABASE_URL:-}" ]]; then
  echo "Starting @cookbook/api (Postgres) and @cookbook/web (Vite HMR)..."
  $PNPM --filter @cookbook/api exec tsx watch src/index.ts &
else
  echo "Starting @cookbook/api (local PGlite at data/pglite/) and @cookbook/web (Vite HMR)..."
  $PNPM --filter @cookbook/api exec tsx watch src/dev-entry.ts &
fi

$PNPM --filter @cookbook/web dev &
wait
