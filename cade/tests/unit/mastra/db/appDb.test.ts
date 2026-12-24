import { createClient } from "@libsql/client";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

/* An app.db that an earlier version made: the kinds of its vault stood in a CHECK. */

const OLD_VAULT = `CREATE TABLE id_vault (
  filing_id  TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('SSN','ITIN','ATIN','EIN','TIN','RTN','ACCT','ID')),
  token      TEXT NOT NULL,
  value      TEXT NOT NULL,
  said       TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (filing_id, value),
  UNIQUE (filing_id, token)
)`;
const NEW_VALUE = `INSERT INTO id_vault (filing_id, user_id, kind, token, value)
  VALUES ('filing', 'owner', 'NAME', '[NAME-1]', 'Okonedo')`;

/* A database with that vault and one number in it. Each `open` is a process that starts on it. */
async function oldDatabase() {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "openreturn-app-db-test-")), "app.db");
  const db = createClient({ url: `file:${file}` });
  await db.batch([
    `CREATE TABLE filings (id TEXT PRIMARY KEY, tax_year INTEGER NOT NULL,
       status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL DEFAULT '2026-01-01')`,
    OLD_VAULT,
    "INSERT INTO filings (id, tax_year) VALUES ('filing', 2025)",
    `INSERT INTO id_vault VALUES
       ('filing', 'owner', 'SSN', '[SSN-1]', '666-47-3826', 'SSN', '2026-01-01T00:00:00.000Z')`,
  ]);
  const open = async () => {
    vi.resetModules();
    process.env.APP_DB_PATH = file;
    return import("../../../../src/mastra/db/appDb");
  };
  const all = async (sql: string) => (await db.execute(sql)).rows.map((row) => Object.values(row));
  return { db, open, all };
}

describe("an app.db whose vault lists its kinds in a CHECK", () => {
  it("takes the kinds added since, and keeps its rows", async () => {
    const { db, open, all } = await oldDatabase();
    await expect(db.execute(NEW_VALUE)).rejects.toThrow(/CHECK/);
    const { ensureAppSchema, getAppDb } = await open();
    await ensureAppSchema();
    await getAppDb().execute(NEW_VALUE);
    expect(await all("SELECT kind, token, value, said, created_at FROM id_vault")).toEqual([
      ["SSN", "[SSN-1]", "666-47-3826", "SSN", "2026-01-01T00:00:00.000Z"],
      ["NAME", "[NAME-1]", "Okonedo", "", expect.any(String)],
    ]);
    await expect(getAppDb().execute(NEW_VALUE)).rejects.toThrow(/UNIQUE/);
    /* A filing's vault still goes with the filing. */
    await getAppDb().execute("DELETE FROM filings");
    expect(await all("SELECT * FROM id_vault")).toEqual([]);
  });

  it("opens with a row whose filing was deleted by a tool that leaves the vault alone", async () => {
    const { db, open, all } = await oldDatabase();
    await db.execute("PRAGMA foreign_keys = OFF");
    await db.execute(
      "INSERT INTO id_vault (filing_id, user_id, kind, token, value) SELECT 'gone', user_id, kind, token, value FROM id_vault",
    );
    await (await open()).ensureAppSchema();
    expect(await all("SELECT filing_id, token FROM id_vault")).toEqual([["filing", "[SSN-1]"]]);
  });

  it("loses nothing when two processes start at the same moment, or later", async () => {
    const { open, all } = await oldDatabase();
    const both = [await open(), await open()];
    await Promise.all(both.map((each) => each.ensureAppSchema()));
    await both[0].getAppDb().execute(NEW_VALUE);
    await (await open()).ensureAppSchema();
    expect(await all("SELECT token FROM id_vault ORDER BY rowid")).toEqual([
      ["[SSN-1]"],
      ["[NAME-1]"],
    ]);
    expect(await all("SELECT name FROM sqlite_master WHERE name GLOB 'id_vault*'")).toHaveLength(1);
  });
});
