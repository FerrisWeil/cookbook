import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";

import { loadMcpConfig } from "./config.js";
import {
  createCommitHub,
  notifyingRecipeStore,
  notifyingSessionStore,
} from "./commits.js";
import { getReadyStatus } from "./health.js";
import { listen } from "./http.js";
import { listenMcp } from "./mcp/http.js";
import { createDirectCookbookApi } from "./mcp/service.js";
import {
  applyMigrations,
  applySeed,
  type QueryResult,
  type ReleasableClient,
  type SqlClient,
} from "./migrate.js";
import { createPgRecipeStore } from "./recipes/index.js";
import { createPgSessionStore } from "./sessions/index.js";

if (process.env.NODE_ENV === "production") {
  console.error("dev-entry.ts must not run with NODE_ENV=production");
  process.exit(1);
}

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const dataDir = process.env.PGLITE_DATA_DIR?.trim() || join(repoRoot, "data/pglite");
const migrationsDir = process.env.MIGRATIONS_DIR?.trim() || join(repoRoot, "db/migrations");
const seedFile = process.env.SEED_FILE?.trim() || join(repoRoot, "db/seed.sql");
const bindHost = process.env.BIND_HOST?.trim() || "127.0.0.1";
const port = Number(process.env.PORT?.trim() || "3000");
const apiAuthTokenMcp =
  process.env.API_AUTH_TOKEN_MCP?.trim() || "local-dev-api-mcp-token-not-for-nas";
const apiAuthTokenWeb =
  process.env.API_AUTH_TOKEN_WEB?.trim() || "local-dev-api-web-token-not-for-nas";

const mcpConfig = loadMcpConfig({
  ...process.env,
  MCP_AUTH_TOKEN: process.env.MCP_AUTH_TOKEN?.trim() || "local-dev-token-not-for-nas",
  MCP_ALLOW_DEV_TOKEN: "1",
});

mkdirSync(dataDir, { recursive: true });
const pglite = new PGlite(dataDir);

let txDepth = 0;
async function run(sqlText: string, params?: unknown[]): Promise<QueryResult> {
  const upper = sqlText.trim().toUpperCase();
  if (upper === "BEGIN") {
    txDepth += 1;
    if (txDepth > 1) {
      return { rowCount: 0, rows: [] };
    }
  } else if (upper === "COMMIT" || upper === "ROLLBACK") {
    if (txDepth > 1) {
      txDepth -= 1;
      return { rowCount: 0, rows: [] };
    }
    txDepth = 0;
  }

  if (!params || params.length === 0) {
    const results = await pglite.exec(sqlText);
    const last = results[results.length - 1];
    const rows = (last?.rows ?? []) as Array<Record<string, unknown>>;
    return {
      rowCount: rows.length > 0 ? rows.length : (last?.affectedRows ?? 0),
      rows,
    };
  }
  const result = await pglite.query(sqlText, params);
  const rows = result.rows as Array<Record<string, unknown>>;
  return {
    rowCount: rows.length > 0 ? rows.length : (result.affectedRows ?? 0),
    rows,
  };
}

const client: SqlClient = { query: run };
const checkout = async (): Promise<ReleasableClient> => ({
  query: run,
  release() {},
});

await applyMigrations(checkout, migrationsDir);
await applySeed(client, seedFile);
console.log(`pglite ready at ${dataDir} (migrations and seed applied)`);

const commits = createCommitHub();
const recipes = notifyingRecipeStore(createPgRecipeStore(checkout), commits);
const sessions = notifyingSessionStore(createPgSessionStore(checkout), commits);

const api = await listen(bindHost, port, {
  getReady: () => getReadyStatus(client),
  recipes,
  sessions,
  callerTokens: [apiAuthTokenMcp, apiAuthTokenWeb],
  commits,
});
console.log(`cookbook-api (dev) listening on ${bindHost}:${port} (${api.url})`);

const mcp = await listenMcp(
  mcpConfig,
  createDirectCookbookApi({ recipes, sessions }),
);
console.log(
  `cookbook-mcp (dev) listening on ${mcpConfig.bindHost}:${mcpConfig.port} (${mcp.url}/mcp)`,
);

async function shutdown(signal: string): Promise<void> {
  console.log(`received ${signal}, shutting down`);
  await Promise.all([
    api.close(),
    new Promise<void>((resolveClose) => mcp.server.close(() => resolveClose())),
  ]);
  await pglite.close();
  process.exit(0);
}

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
