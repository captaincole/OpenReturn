/*
 * A test kernel over a real SQLite database (libsql in memory), so the
 * desktop's tests run Cade's own SQL. The desktop tables match db.rs.
 */
import { createClient, type InValue } from "@libsql/client";
import { createMemoryKernel } from "../../src/kernel/nodeKernel";
import type { DbAdapter, DesktopKernel, SqlResult, SqlValue } from "../../src/kernel/types";

const DESKTOP_TABLES = [
  `CREATE TABLE IF NOT EXISTS desktop_threads (
     id TEXT PRIMARY KEY, filing_id TEXT NOT NULL, conversation TEXT NOT NULL,
     loaded_tools_json TEXT NOT NULL DEFAULT '[]',
     working_memory_json TEXT NOT NULL DEFAULT '{"plan":[]}',
     updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`,
  `CREATE TABLE IF NOT EXISTS desktop_messages (
     id TEXT PRIMARY KEY, thread_id TEXT NOT NULL REFERENCES desktop_threads(id) ON DELETE CASCADE,
     role TEXT NOT NULL, content TEXT NOT NULL, tool_calls_json TEXT, tool_call_id TEXT,
     tool_name TEXT, attachment_name TEXT,
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`,
  `CREATE TABLE IF NOT EXISTS desktop_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
];

export async function createSqliteKernel(
  options: Parameters<typeof createMemoryKernel>[0] = {},
): Promise<DesktopKernel> {
  const client = createClient({ url: ":memory:" });
  for (const ddl of DESKTOP_TABLES) await client.execute(ddl);
  const toResult = (rs: Awaited<ReturnType<typeof client.execute>>): SqlResult => ({
    rows: rs.rows.map((row) =>
      Object.fromEntries(rs.columns.map((column) => [column, row[column]])),
    ),
    rowsAffected: rs.rowsAffected,
  });
  const run = async (sql: string, params: SqlValue[] = []) =>
    toResult(await client.execute({ sql, args: params as InValue[] }));
  const db: DbAdapter = {
    query: async (sql, params) => (await run(sql, params)).rows,
    execute: run,
    run,
    async batch(statements) {
      const results = await client.batch(
        statements.map((statement) => ({
          sql: statement.sql,
          args: (statement.params ?? []) as InValue[],
        })),
        "write",
      );
      return results.map(toResult);
    },
  };
  const base = createMemoryKernel(options);
  const blobs = new Map<string, Uint8Array>();
  return {
    ...base,
    db,
    blobs: {
      ...base.blobs,
      async saveBlob(path, bytes) {
        blobs.set(path, bytes);
        return path;
      },
      async readBlob(path) {
        const bytes = blobs.get(path);
        if (!bytes) throw new Error(`no blob ${path}`);
        return bytes;
      },
      async deleteBlob(path) {
        for (const key of [...blobs.keys()])
          if (key === path || key.startsWith(`${path}/`)) blobs.delete(key);
      },
    },
  };
}
