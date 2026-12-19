# `@cookbook/mcp`

MCP Streamable HTTP server for Chef (bearer-token auth + host/origin allowlist). Currently proxies recipe and session operations to `@cookbook/api` over HTTP.

## Key files

- `src/index.ts` / `src/http.ts` — HTTP server, bearer auth, host/origin gating
- `src/mcp.ts` — MCP tool definitions (`hello`, recipe tools, session tools)
- `src/api.ts` — HTTP client to `@cookbook/api`
- `src/auth.ts` / `src/host.ts` — constant-time token check and Tailscale CGNAT allowlist

## Commands

```bash
pnpm --filter @cookbook/mcp dev
pnpm --filter @cookbook/mcp lint
pnpm --filter @cookbook/mcp test
pnpm --filter @cookbook/mcp build
```

See [docs/mcp.md](../../docs/mcp.md).
