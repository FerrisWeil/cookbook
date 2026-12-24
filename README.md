# Cookbook (Deprecated / Archived)

> **This repository is archived and read-only.** Active development has moved into the author's private monorepo alongside the shared UI design system. No further updates will be published here.

Self-hosted family recipe app for home use over Tailscale. Public portfolio repository — recipes, personal notes, and secrets stay off git and live on the Unraid NAS.

[Chef](https://github.com/FerrisWeil/nas-mcp) (separate chatbot repo) reads and saves recipes through this repo's MCP server.

## Quick start

```bash
make start       # or: docker compose up --build
```

Run `make` (or `make help`) to list all shortcuts (`start`, `start-d`, `down`, `logs`, `check`, `smoke`, `test-search`).

| Service | URL |
| --- | --- |
| Web (PWA) | http://localhost:8080 |
| API health | http://localhost:3000/health |
| API ready (Postgres + seed) | http://localhost:3000/health/ready |
| MCP health | http://localhost:8787/health |
| MCP endpoint (bearer required) | http://localhost:8787/mcp |

Local dev MCP token (never use on NAS): `local-dev-token-not-for-nas`.

Stop with `make down`. Postgres state lives in the `cookbook_pg` volume.

## Map

| Path | What lives here |
| --- | --- |
| [apps/api](apps/api/README.md) | Fastify 5 HTTP API (`:3000`), MCP server (`:8787`), Postgres migrations/seed, recipes & cooking sessions |
| [apps/web](apps/web/README.md) | Vite + React PWA & Playwright search tests |
| [packages/shared](packages/shared/README.md) | Shared TypeScript types and helpers |
| [packages/ui](packages/ui/README.md) | Shared UI design tokens and theme |
| [packages/test](packages/test/README.md) | Legacy `verifies()` test compatibility shim |
| [db](db/README.md) | Postgres SQL migrations, init scripts, and seed |
| [deploy/nas](deploy/nas/README.md) | Unraid Docker Compose + Tailscale sidecars (no host ports) |
| [docs](docs/README.md) | Living topic docs (API, MCP, recipes, web, security, Unraid) |

## Local checks (no Docker)

Requires Node 22+ and Corepack (`pnpm` is pinned in `package.json`).

```bash
corepack enable
pnpm install
make check   # lint, unit tests, build, gitleaks, pnpm audit
make smoke   # full-stack Compose smoke checks
```

## License

MIT. Family recipes are not in this repository.
