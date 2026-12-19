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

if [[ -z "${DATABASE_URL:-}" || -z "${MIGRATOR_DATABASE_URL:-}" ]]; then
  cat >&2 <<'EOF'
DATABASE_URL and MIGRATOR_DATABASE_URL must be set (in your shell or .env).

For example, with a local Postgres database:
  export MIGRATOR_DATABASE_URL="postgres://cookbook_migrator:<pw>@127.0.0.1:5432/cookbook"
  export DATABASE_URL="postgres://cookbook_app:<pw>@127.0.0.1:5432/cookbook"

Or start the full Docker stack instead:
  make start
EOF
  exit 1
fi

cleanup() {
  local code=$?
  trap - INT TERM EXIT
  kill 0 2>/dev/null || true
  wait 2>/dev/null || true
  exit "$code"
}
trap cleanup INT TERM EXIT

echo "Starting @cookbook/api (:${PORT} API, :${MCP_PORT} MCP) and @cookbook/web (Vite HMR)..."
pnpm --filter @cookbook/api exec tsx watch src/index.ts &
pnpm --filter @cookbook/web dev &
wait
