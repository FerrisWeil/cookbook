# `@cookbook/api`

Single Node 22 / TypeScript server hosting both the **Fastify 5 HTTP API (`:3000`)** and the **Cookbook MCP server (`:8787`)**.

## Key files

- `src/index.ts` — config, DB pools (migrator + app), migrations/seed, Fastify HTTP listener (`:3000`), MCP listener (`:8787`), shutdown
- `src/http.ts` — HTTP API routes and contract
- `src/config.ts` — env loading (`POSTGRES_*` / `DATABASE_URL`, `PORT`, `MCP_PORT`, caller tokens, `MCP_AUTH_TOKEN`, `MCP_HOSTNAME`)
- `src/migrate.ts` — SQL migration runner and seed loader
- `src/health.ts` — `/health` and `/health/ready`
- `src/recipes/` — recipe domain (`pg.ts`, `memory.ts`, `parse.ts`, `query-sql.ts`, `types.ts`)
- `src/sessions/` — cooking session domain (`domain.ts`, `pg.ts`, `memory.ts`, `snapshot.ts`)
- `src/commits.ts` / `src/mutations.ts` — live SSE mutation tracking and events
- `src/mcp/` — MCP Streamable HTTP server (`http.ts`, `server.ts`, `service.ts`, `auth.ts`, `host.ts`) calling `recipes` and `sessions` directly in-process

## Commands

```bash
pnpm --filter @cookbook/api dev
pnpm --filter @cookbook/api lint
pnpm --filter @cookbook/api test
pnpm --filter @cookbook/api build
```

See [docs/api.md](../../docs/api.md), [docs/mcp.md](../../docs/mcp.md), and [docs/recipes.md](../../docs/recipes.md).
