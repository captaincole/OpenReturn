import { createClient, type Client } from "@libsql/client";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { latestInputWriteAtIn } from "./inputWrites";

/* The columns the query reads, as in cade/src/mastra/db/appDb.ts. */
const TABLES = [
  `CREATE TABLE tax_facts (id TEXT, filing_id TEXT, fact_key TEXT, created_at TEXT)`,
  `CREATE TABLE assumptions (id TEXT, filing_id TEXT, fact_key TEXT, created_at TEXT)`,
  `CREATE TABLE ai_decisions (id TEXT, filing_id TEXT, created_at TEXT, verdict TEXT, verdict_at TEXT)`,
  `CREATE TABLE open_questions (id TEXT, filing_id TEXT, created_at TEXT)`,
  `CREATE TABLE requested_actions (id TEXT, filing_id TEXT, created_at TEXT, resolved_at TEXT)`,
];

describe("latestInputWriteAtIn", () => {
  let dir: string;
  let db: Client;

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), "input-writes-"));
    db = createClient({ url: `file:${join(dir, "app.db")}` });
    for (const sql of TABLES) await db.execute(sql);
  });

  afterEach(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const run = (sql: string) => db.execute(sql);

  it("is null for a filing with no inputs", async () => {
    expect(await latestInputWriteAtIn(db, "f1")).toBeNull();
  });

  it("takes the newest fact, assumption or decision of the filing", async () => {
    await run(`INSERT INTO tax_facts VALUES ('a', 'f1', 'wages', '2026-03-01T10:00:00.000Z')`);
    await run(`INSERT INTO assumptions VALUES ('b', 'f1', 'mortgage', '2026-03-01T11:00:00.000Z')`);
    await run(
      `INSERT INTO ai_decisions VALUES ('c', 'f1', '2026-03-01T12:00:00.000Z', NULL, NULL)`,
    );
    await run(`INSERT INTO tax_facts VALUES ('d', 'f2', 'wages', '2026-03-09T00:00:00.000Z')`);
    expect(await latestInputWriteAtIn(db, "f1")).toBe("2026-03-01T12:00:00.000Z");
  });

  it("ignores a review verdict, an open question and an upload card", async () => {
    await run(`INSERT INTO tax_facts VALUES ('a', 'f1', 'wages', '2026-03-01T10:00:00.000Z')`);
    await run(
      `INSERT INTO ai_decisions VALUES ('c', 'f1', '2026-03-01T09:00:00.000Z', NULL, NULL)`,
    );
    await run(
      `UPDATE ai_decisions SET verdict = 'accurate', verdict_at = '2026-03-02T00:00:00.000Z'`,
    );
    await run(`INSERT INTO open_questions VALUES ('q', 'f1', '2026-03-03T00:00:00.000Z')`);
    await run(
      `INSERT INTO requested_actions VALUES ('r', 'f1', '2026-03-03T00:00:00.000Z', '2026-03-04T00:00:00.000Z')`,
    );
    expect(await latestInputWriteAtIn(db, "f1")).toBe("2026-03-01T10:00:00.000Z");
  });
});
