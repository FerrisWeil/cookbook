# `@cookbook/web`

Responsive PWA frontend built with Vite + React + TypeScript.

- Proxies `/api/` to `@cookbook/api` (via `dev-proxy.ts` locally and nginx in Docker).
- Uses `@cookbook/shared` for types and `@cookbook/ui` for design tokens/theme.
- Functional search tests live in Playwright (`pnpm --filter @cookbook/web test:search`).

## Commands

```bash
pnpm --filter @cookbook/web dev
pnpm --filter @cookbook/web lint
pnpm --filter @cookbook/web test
pnpm --filter @cookbook/web test:search
pnpm --filter @cookbook/web build
```

See [docs/web.md](../../docs/web.md).
