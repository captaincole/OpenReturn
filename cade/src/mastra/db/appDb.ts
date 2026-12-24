import { createClient, type Client } from "@libsql/client";
import "dotenv/config";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * There is no RLS: every domain helper takes a Scope and writes its own WHERE clauses.
 * Set APP_DB_PATH: the module-relative default resolves differently in Mastra's bundle.
 */

const MODULE_DIR = dirname(fileURLToPath(import.meta.url)); // …/src/mastra/db
const DEFAULT_DB_PATH = resolve(MODULE_DIR, "../../../.data/app.db");

function appDbPath(): string {
  return process.env.APP_DB_PATH ? resolve(process.env.APP_DB_PATH) : DEFAULT_DB_PATH;
}

/** Build only in requireUserContext or after a route's membership check. */
export interface Scope {
  userId: string;
  filingId: string;
}

export const asStr = (value: unknown): string => (value == null ? "" : String(value));
export const asStrOrNull = (value: unknown): string | null =>
  value == null ? null : String(value);
export const asNum = (value: unknown): number => (value == null ? 0 : Number(value));
export const asNumOrNull = (value: unknown): number | null =>
  value == null ? null : Number(value);
export const asJson = (value: unknown): unknown =>
  value == null ? null : JSON.parse(String(value));

export const nowIso = (): string => new Date().toISOString();

let cached: Client | null = null;
let schemaReady: Promise<void> | null = null;

/*
 * The desktop app (desktop/) runs these db modules in its WebView and hands in
 * a client over its own SQLite file. Call before the first getAppDb().
 */
export function setAppDbClient(client: Client): void {
  cached = client;
  schemaReady = null;
}

export function getAppDb(): Client {
  if (cached) return cached;
  const path = appDbPath();
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 }); // owner-only: tax data
  cached = createClient({ url: `file:${path}` });
  return cached;
}

/*
 * REDACT_IDS: each ID number the model saw as a token ([SSN-1]) and its real value
 * as written (idVault.ts). Plaintext like tax_facts. One token per value in a filing.
 * `kind` is the kind in the token's text. `said` lists the kinds the number was
 * called outright ("SSN,ACCT"); empty when its kind was only assumed.
 */
const idVaultDdl = (table: string) => `CREATE TABLE IF NOT EXISTS ${table} (
           filing_id  TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           user_id    TEXT NOT NULL,
           kind       TEXT NOT NULL,
           token      TEXT NOT NULL,
           value      TEXT NOT NULL,
           said       TEXT NOT NULL DEFAULT '',
           created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           UNIQUE (filing_id, value),
           UNIQUE (filing_id, token)
         )`;

const APP_SCHEMA_DDL: string[] = [
  /*
   * The people of this instance. The web app writes the rows (its /setup screen);
   * Cade only reads them (db/users.ts). Keep the DDL in sync with web/lib/userStore.ts.
   */
  `CREATE TABLE IF NOT EXISTS users (
           id            TEXT PRIMARY KEY,
           email         TEXT NOT NULL UNIQUE,
           display_name  TEXT NOT NULL,
           created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
         )`,
  `CREATE TABLE IF NOT EXISTS filings (
           id         TEXT PRIMARY KEY,
           tax_year   INTEGER NOT NULL,
           status     TEXT NOT NULL DEFAULT 'draft',
           created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
         )`,
  `CREATE INDEX IF NOT EXISTS idx_filings_tax_year ON filings(tax_year)`,
  `CREATE TABLE IF NOT EXISTS filing_members (
           filing_id  TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           user_id    TEXT NOT NULL,
           role       TEXT NOT NULL CHECK (role IN ('owner')),
           added_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           revoked_at TEXT,
           PRIMARY KEY (filing_id, user_id)
         )`,
  `CREATE INDEX IF NOT EXISTS idx_filing_members_user ON filing_members(user_id) WHERE revoked_at IS NULL`,
  `CREATE TABLE IF NOT EXISTS tax_facts (
           id          TEXT PRIMARY KEY,
           user_id     TEXT NOT NULL,
           filing_id   TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           tax_year    INTEGER NOT NULL,
           category    TEXT NOT NULL,
           fact_key    TEXT NOT NULL,
           fact_value  TEXT,
           source_note TEXT,
           created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
         )`,
  `CREATE INDEX IF NOT EXISTS idx_tax_facts_filing ON tax_facts(filing_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_tax_facts_key ON tax_facts(filing_id, fact_key)`,
  /* Numbers for calculations only (the engine's assumptions): the tax_facts shape, never read as facts. */
  `CREATE TABLE IF NOT EXISTS assumptions (
           id          TEXT PRIMARY KEY,
           user_id     TEXT NOT NULL,
           filing_id   TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           tax_year    INTEGER NOT NULL,
           category    TEXT NOT NULL,
           fact_key    TEXT NOT NULL,
           fact_value  TEXT,
           source_note TEXT,
           created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
         )`,
  `CREATE INDEX IF NOT EXISTS idx_assumptions_filing ON assumptions(filing_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS open_questions (
           id          TEXT PRIMARY KEY,
           user_id     TEXT NOT NULL,
           filing_id   TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           status      TEXT NOT NULL DEFAULT 'open',
           question    TEXT NOT NULL,
           context     TEXT,
           decision_id TEXT,
           created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           resolved_at TEXT
         )`,
  `CREATE INDEX IF NOT EXISTS idx_open_questions_filing ON open_questions(filing_id, status)`,
  `CREATE TABLE IF NOT EXISTS ai_decisions (
           id                       TEXT PRIMARY KEY,
           user_id                  TEXT NOT NULL,
           filing_id                TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           tax_year                 INTEGER NOT NULL,
           decision_key             TEXT NOT NULL,
           decision                 TEXT,
           rationale                TEXT NOT NULL,
           supporting_fact_keys     TEXT,
           confidence               TEXT NOT NULL,
           dissenting_considerations TEXT,
           authority_citations      TEXT,
           source_note              TEXT,
           created_at               TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           verdict                  TEXT,
           verdict_reason           TEXT,
           verdict_at               TEXT,
           latest_review_run_id     TEXT
         )`,
  `CREATE INDEX IF NOT EXISTS idx_ai_decisions_filing ON ai_decisions(filing_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS user_documents (
           id           TEXT PRIMARY KEY,
           user_id      TEXT NOT NULL,
           filing_id    TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           category     TEXT NOT NULL CHECK (category IN ('drafts','finals','uploads')),
           scenario     TEXT,
           filename     TEXT NOT NULL,
           storage_path TEXT NOT NULL,
           size_bytes   INTEGER,
           mime_type    TEXT,
           expires_at   TEXT,
           created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           metadata     TEXT
         )`,
  `CREATE INDEX IF NOT EXISTS idx_user_documents_filing ON user_documents(filing_id, category, created_at)`,
  `CREATE TABLE IF NOT EXISTS requested_actions (
           id                   TEXT PRIMARY KEY,
           user_id              TEXT NOT NULL,
           filing_id            TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           tax_year             INTEGER NOT NULL,
           conversation         TEXT NOT NULL CHECK (conversation IN ('return','deductions')),
           kind                 TEXT NOT NULL CHECK (kind IN ('upload','confirm','decide')),
           title                TEXT NOT NULL,
           detail               TEXT,
           document_type        TEXT,
           accept_pattern       TEXT,
           status               TEXT NOT NULL DEFAULT 'open'
                                CHECK (status IN ('open','processing','resolved','skipped','dismissed')),
           resolved_document_id TEXT,
           created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           resolved_at          TEXT
         )`,
  `CREATE INDEX IF NOT EXISTS idx_requested_actions_filing ON requested_actions(filing_id, status, created_at)`,
  `CREATE TABLE IF NOT EXISTS review_runs (
           id              TEXT PRIMARY KEY,
           decision_id     TEXT NOT NULL,
           user_id         TEXT NOT NULL,
           filing_id       TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           status          TEXT NOT NULL CHECK (status IN ('running','completed','failed')),
           final_verdict   TEXT,
           iteration_count INTEGER,
           error           TEXT,
           started_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           completed_at    TEXT,
           duration_ms     INTEGER
         )`,
  `CREATE INDEX IF NOT EXISTS idx_review_runs_decision ON review_runs(decision_id)`,
  `CREATE TABLE IF NOT EXISTS review_run_steps (
           id          TEXT PRIMARY KEY,
           run_id      TEXT NOT NULL,
           user_id     TEXT NOT NULL,
           filing_id   TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           iteration   INTEGER NOT NULL,
           step_kind   TEXT NOT NULL,
           input_json  TEXT,
           output_json TEXT,
           duration_ms INTEGER,
           created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
         )`,
  `CREATE INDEX IF NOT EXISTS idx_review_run_steps_run ON review_run_steps(run_id, iteration)`,
  /* Ask threads are person-scoped, not filing-scoped. log_json is the raw query log. */
  `CREATE TABLE IF NOT EXISTS ask_threads (
           id         TEXT PRIMARY KEY,
           user_id    TEXT NOT NULL,
           title      TEXT NOT NULL,
           created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
         )`,
  `CREATE TABLE IF NOT EXISTS ask_turns (
           id             TEXT PRIMARY KEY,
           thread_id      TEXT NOT NULL REFERENCES ask_threads(id) ON DELETE CASCADE,
           user_id        TEXT NOT NULL,
           turn_index     INTEGER NOT NULL,
           question       TEXT NOT NULL,
           status         TEXT NOT NULL CHECK (status IN ('running','completed','failed')),
           stage          TEXT,
           answer         TEXT,
           coverage       TEXT CHECK (coverage IN ('covered','partial','not_covered')),
           citations_json TEXT,
           missing_docs_json TEXT,
           log_json       TEXT,
           error          TEXT,
           created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           completed_at   TEXT,
           duration_ms    INTEGER
         )`,
  `CREATE INDEX IF NOT EXISTS idx_ask_turns_thread ON ask_turns(thread_id, turn_index)`,
  `CREATE TABLE IF NOT EXISTS prior_year_ingest_runs (
           id                  TEXT PRIMARY KEY,
           user_id             TEXT NOT NULL,
           filing_id           TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
           document_id         TEXT NOT NULL,
           filename            TEXT NOT NULL,
           status              TEXT NOT NULL CHECK (status IN ('running','completed','failed')),
           stage               TEXT,
           page_count          INTEGER,
           pages_triaged       INTEGER,
           groups_total        INTEGER,
           groups_completed    INTEGER,
           forms_detected_json TEXT,
           facts_written_json  TEXT,
           warnings_json       TEXT,
           error               TEXT,
           started_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
           completed_at        TEXT,
           duration_ms         INTEGER
         )`,
  `CREATE INDEX IF NOT EXISTS idx_prior_year_runs_filing ON prior_year_ingest_runs(filing_id, started_at)`,
  idVaultDdl("id_vault"),
];

/*
 * The vault's first table named its kinds in a CHECK, so it takes no name or address.
 * SQLite can't drop a CHECK: the rows move to a table without one. Of two processes that
 * start at once, the second waits and only copies them once more.
 */
async function dropVaultCheck(db: Client): Promise<void> {
  const { rows } = await db.execute("SELECT sql FROM sqlite_master WHERE name = 'id_vault'");
  if (!asStr(rows[0]?.sql).includes("CHECK")) return;
  const columns = "filing_id, user_id, kind, token, value, said, created_at";
  await db.batch(
    [
      idVaultDdl("id_vault_next"),
      /* Not a row whose filing went without it: it would keep the app from starting. */
      `INSERT INTO id_vault_next (${columns}) SELECT ${columns} FROM id_vault
         WHERE filing_id IN (SELECT id FROM filings) ORDER BY rowid`,
      "DROP TABLE id_vault",
      "ALTER TABLE id_vault_next RENAME TO id_vault",
    ],
    "write",
  );
}

export function ensureAppSchema(): Promise<void> {
  if (schemaReady) return schemaReady;
  schemaReady = (async () => {
    const db = getAppDb();
    // FK ON DELETE CASCADE (domain rows → filings) needs this per connection.
    await db.execute("PRAGMA foreign_keys = ON");
    /* Another process may be writing, or moving the vault's rows: wait for it instead of failing. */
    await db.execute("PRAGMA busy_timeout = 5000");
    await db.batch(APP_SCHEMA_DDL, "write");
    await dropVaultCheck(db);
  })();
  return schemaReady;
}
