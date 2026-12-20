import type { Client } from "@libsql/client";

/*
 * The newest write of a fact, an assumption or a decision of the filing: the inputs a PDF
 * is made from. These tables are append-only. A review re-stamps a decision's verdict
 * (verdict_at), never its created_at, so a review does not count as a change; neither do
 * open questions, upload cards or chat messages, which live in other tables.
 */
export async function latestInputWriteAtIn(db: Client, filingId: string): Promise<string | null> {
  const res = await db.execute({
    sql: `SELECT MAX(created_at) AS latest FROM (
            SELECT created_at FROM tax_facts WHERE filing_id = ?
            UNION ALL SELECT created_at FROM assumptions WHERE filing_id = ?
            UNION ALL SELECT created_at FROM ai_decisions WHERE filing_id = ?
          )`,
    args: [filingId, filingId, filingId],
  });
  const latest = res.rows[0]?.latest;
  return latest == null ? null : String(latest);
}
