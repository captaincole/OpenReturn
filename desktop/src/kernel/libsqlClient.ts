/*
 * A @libsql/client Client over the kernel's SQLite file, so Cade's own db
 * modules (cade/src/mastra/db) run in the WebView unchanged. Cade uses
 * execute() and batch() with positional arguments; the rest of Client throws.
 */
import type { Client, InStatement, InValue, ResultSet, Row } from "@libsql/client";
import type { DbAdapter, SqlResult, SqlValue } from "./types";

function toSqlValue(value: InValue | undefined): SqlValue {
  if (value === undefined || value === null) return null;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" || typeof value === "number") return value;
  throw new Error("The desktop database takes text, numbers and null, not binary values.");
}

function toStatement(statement: InStatement, args?: unknown): { sql: string; params: SqlValue[] } {
  const sql = typeof statement === "string" ? statement : statement.sql;
  const raw = typeof statement === "string" ? args : statement.args;
  if (raw === undefined || raw === null) return { sql, params: [] };
  if (!Array.isArray(raw)) {
    throw new Error("The desktop database takes positional arguments only.");
  }
  return { sql, params: raw.map((value) => toSqlValue(value as InValue)) };
}

function toRow(columns: string[], record: Record<string, unknown>): Row {
  const row = columns.map((column) => record[column]) as unknown as Row;
  columns.forEach((column) => {
    Object.defineProperty(row, column, { value: record[column], enumerable: true });
  });
  return row;
}

function toResultSet(result: SqlResult): ResultSet {
  const columns = result.rows.length > 0 ? Object.keys(result.rows[0]) : [];
  const rows = result.rows.map((record) => toRow(columns, record));
  return {
    columns,
    columnTypes: columns.map(() => ""),
    rows,
    rowsAffected: result.rowsAffected,
    lastInsertRowid: undefined,
    toJSON: () => ({ columns, rows: result.rows, rowsAffected: result.rowsAffected }),
  };
}

const unsupported = (name: string) => () => {
  throw new Error(`The desktop database client has no ${name}().`);
};

export function createKernelLibsqlClient(db: DbAdapter): Client {
  const client = {
    closed: false,
    protocol: "file",
    async execute(statement: InStatement, args?: unknown): Promise<ResultSet> {
      const { sql, params } = toStatement(statement, args);
      return toResultSet(await db.run(sql, params));
    },
    async batch(statements: InStatement[]): Promise<ResultSet[]> {
      const results = await db.batch(statements.map((statement) => toStatement(statement)));
      return results.map(toResultSet);
    },
    migrate: unsupported("migrate"),
    transaction: unsupported("transaction"),
    executeMultiple: unsupported("executeMultiple"),
    sync: unsupported("sync"),
    reconnect: unsupported("reconnect"),
    close: () => {},
  };
  return client as unknown as Client;
}
