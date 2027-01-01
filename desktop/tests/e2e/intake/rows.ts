/* What a return holds, read from the app's own database through the kernel. */
import { invoke } from "../support/app.ts";

type Row = Record<string, unknown>;

export const query = (sql: string, params: string[] = []): Promise<Row[]> =>
  invoke<Row[]>("db_query", { sql, params });

function parse(text: unknown): unknown {
  if (typeof text !== "string") return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export interface StoredFact {
  category: string;
  value: unknown;
}

/* Rows are append-only: in the order of their dates, the newest row of a key wins. */
export async function factsOf(filing: string): Promise<Map<string, StoredFact>> {
  const rows = await query(
    `SELECT category, fact_key, fact_value FROM tax_facts WHERE filing_id = ?
     ORDER BY created_at, rowid`,
    [filing],
  );
  return new Map(
    rows.map((row): [string, StoredFact] => {
      const value = parse(row.fact_value);
      return [String(row.fact_key), { category: String(row.category), value }];
    }),
  );
}

export async function decisionsOf(filing: string): Promise<Map<string, unknown>> {
  const rows = await query(
    `SELECT decision_key, decision FROM ai_decisions WHERE filing_id = ? ORDER BY created_at, rowid`,
    [filing],
  );
  return new Map(rows.map((row) => [String(row.decision_key), parse(row.decision)]));
}

export async function verdictCounts(filing: string): Promise<Record<string, number>> {
  const rows = await query(
    `SELECT coalesce(verdict, 'none') AS verdict, count(*) AS n FROM ai_decisions
     WHERE filing_id = ? GROUP BY 1`,
    [filing],
  );
  return Object.fromEntries(rows.map((row) => [String(row.verdict), Number(row.n)]));
}

/*
 * Cade's decisions that never went to Canon. The 1099-B reader's own decisions (the Form
 * 8949 box, "there are sales") have no review on purpose: code makes them, not a model.
 */
export async function unreviewedDecisions(filing: string): Promise<string[]> {
  const rows = await query(
    `SELECT decision_key FROM ai_decisions
     WHERE filing_id = ? AND verdict IS NULL AND coalesce(source_note, '') NOT LIKE 'Auto-%'`,
    [filing],
  );
  return rows.map((row) => String(row.decision_key));
}

/** The decisions that Canon calls wrong, each with his reason. */
export async function rejectedDecisions(filing: string): Promise<string[]> {
  const rows = await query(
    `SELECT decision_key, verdict_reason FROM ai_decisions
     WHERE filing_id = ? AND verdict = 'inaccurate'`,
    [filing],
  );
  return rows.map((row) => `${row.decision_key}: ${String(row.verdict_reason).slice(0, 200)}`);
}

/** The stored documents of one category, newest first. */
export async function documentsOf(filing: string, category: "drafts" | "uploads") {
  const rows = await query(
    `SELECT filename, storage_path FROM user_documents WHERE filing_id = ? AND category = ?
     ORDER BY created_at DESC, rowid DESC`,
    [filing, category],
  );
  return rows.map((row) => ({ filename: String(row.filename), path: String(row.storage_path) }));
}

export const readStored = async (path: string): Promise<Buffer> =>
  Buffer.from(await invoke<number[]>("read_blob", { relativePath: path }));
