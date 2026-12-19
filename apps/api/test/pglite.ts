import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";

import {
  applyMigrations,
  applySeed,
  type QueryResult,
  type ReleasableClient,
  type SqlClient,
} from "../src/migrate.ts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const migrationsDir = join(repoRoot, "db/migrations");
const seedFile = join(repoRoot, "db/seed.sql");

export type TestDb = {
  sql: SqlClient;
  checkout: () => Promise<ReleasableClient>;
  close: () => Promise<void>;
};

export async function createTestDb(): Promise<TestDb> {
  const db = new PGlite();

  async function run(sqlText: string, params?: unknown[]): Promise<QueryResult> {
    if (!params || params.length === 0) {
      const results = await db.exec(sqlText);
      const last = results[results.length - 1];
      const rows = (last?.rows ?? []) as Array<Record<string, unknown>>;
      return {
        rowCount: rows.length > 0 ? rows.length : (last?.affectedRows ?? 0),
        rows,
      };
    }
    const result = await db.query(sqlText, params);
    const rows = result.rows as Array<Record<string, unknown>>;
    return {
      rowCount: rows.length > 0 ? rows.length : (result.affectedRows ?? 0),
      rows,
    };
  }

  // PGlite is single-connection; serialize checked-out transactions so
  // concurrent test assertions cannot interleave BEGIN/COMMIT statements.
  let queue: Promise<void> = Promise.resolve();
  async function checkout(): Promise<ReleasableClient> {
    let releaseLock!: () => void;
    const prev = queue;
    queue = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });
    await prev;
    let released = false;
    return {
      query: run,
      release() {
        if (!released) {
          released = true;
          releaseLock();
        }
      },
    };
  }

  const sql: SqlClient = { query: run };
  await applyMigrations(checkout, migrationsDir);
  await applySeed(sql, seedFile);

  return {
    sql,
    checkout,
    close: () => db.close(),
  };
}
