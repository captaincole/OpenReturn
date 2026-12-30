/*
 * A test kernel over a real SQLite database (libsql in memory), so the
 * desktop's tests run Cade's own SQL. The desktop tables match db.rs.
 */
import { createClient, type InValue } from "@libsql/client";
import { createMemoryKernel } from "../../../src/kernel/nodeKernel";
import type { DbAdapter, DesktopKernel, SqlResult, SqlValue } from "../../../src/kernel/types";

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

/** One passage of a test library. */
export interface LibraryPassage {
  blockId: string;
  publisher: string;
  title: string;
  text: string;
}

/* The tables of a library file that Canon's search reads (canon/src/db/libsql.ts). */
const LIBRARY_TABLES = [
  `CREATE TABLE ref_documents (doc_id TEXT PRIMARY KEY, title TEXT, publisher TEXT,
     tax_year INTEGER, format TEXT, published TEXT)`,
  `CREATE TABLE ref_sections (section_id TEXT PRIMARY KEY, heading TEXT)`,
  `CREATE TABLE ref_blocks (block_id TEXT PRIMARY KEY, doc_id TEXT, section_id TEXT,
     page_num INTEGER, block_type TEXT, text TEXT, contextualized_text TEXT,
     metadata_json TEXT, embedding F32_BLOB(2))`,
  `CREATE VIRTUAL TABLE ref_blocks_fts USING fts5(block_id UNINDEXED, doc_id UNINDEXED, content,
     tokenize = 'porter unicode61')`,
  `CREATE TABLE ref_meta (key TEXT PRIMARY KEY, value TEXT)`,
];

async function createLibrary(passages: LibraryPassage[]) {
  const library = createClient({ url: ":memory:" });
  for (const ddl of LIBRARY_TABLES) await library.execute(ddl);
  for (const { blockId, publisher, title, text } of passages) {
    const docId = blockId.split("::")[0];
    await library.execute({
      sql: `INSERT OR IGNORE INTO ref_documents VALUES (?, ?, ?, 2025, 'html', '2026-01-10')`,
      args: [docId, title, publisher],
    });
    await library.execute({
      sql: `INSERT INTO ref_blocks (block_id, doc_id, page_num, block_type, text)
            VALUES (?, ?, 1, 'paragraph', ?)`,
      args: [blockId, docId, text],
    });
    await library.execute({
      sql: `INSERT INTO ref_blocks_fts VALUES (?, ?, ?)`,
      args: [blockId, docId, text],
    });
  }
  return library;
}

export async function createSqliteKernel(
  options: Parameters<typeof createMemoryKernel>[0] & { corpus?: LibraryPassage[] } = {},
): Promise<DesktopKernel> {
  const corpus = await createLibrary(options.corpus ?? []);
  const client = createClient({ url: ":memory:" });
  await client.execute(`ATTACH DATABASE ':memory:' AS evals`);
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
    corpus: {
      ...base.corpus,
      /* The corpus only: a law file is missing, and a missing file is an error, as in Rust. */
      async query(library, sql, params) {
        if (library !== "corpus") throw new Error(`Library database not found: ${library}`);
        return toResult(await corpus.execute({ sql, args: params as InValue[] })).rows;
      },
    },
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
