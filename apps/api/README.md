# `@cookbook/api`

Fastify 5 HTTP API backed by Postgres. Serves recipes, cooking sessions, live events, and health probes.

## Key files

- `src/index.ts` — config, DB pool, migrations + seed, Fastify listen & shutdown
- `src/http.ts` — route registration and HTTP contract
- `src/config.ts` — env loading (`DATABASE_URL` or `POSTGRES_*`, `PORT`, `BIND_HOST`, auth)
- `src/migrate.ts` — SQL migration runner and seed loader
- `src/health.ts` — `/health` and `/health/ready`
- `src/recipes/` — recipe domain (`pg.ts`, `memory.ts`, `parse.ts`, `query-sql.ts`, `types.ts`)
- `src/sessions/` — cooking session domain (`domain.ts`, `pg.ts`, `memory.ts`, `snapshot.ts`)
- `src/commits.ts` / `src/mutations.ts` — mutation tracking and events

## Commands

```bash
pnpm --filter @cookbook/api dev
pnpm --filter @cookbook/api lint
pnpm --filter @cookbook/api test
pnpm --filter @cookbook/api build
```

See [docs/api.md](../../docs/api.md) and [docs/recipes.md](../../docs/recipes.md).
