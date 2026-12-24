/*
 * Whether a filled PDF still matches the return: a PDF made before the newest answer is out
 * of date. The ledger and the document shelf delete facts, and a deleted row leaves no date
 * to compare. So a database trigger records the time of each deletion, whichever code made it.
 */
import { getAppDb } from "../../../cade/src/mastra/db/appDb";
import type { EngineEvaluationSummary, SerializedFormSummary } from "../engine/engine.worker";
import type { UserDocumentRecord } from "./filingStore";

const FACT_DELETION_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS desktop_fact_deletions (
     filing_id TEXT PRIMARY KEY,
     deleted_at TEXT NOT NULL
   )`,
  `CREATE TRIGGER IF NOT EXISTS desktop_fact_deleted AFTER DELETE ON tax_facts
   BEGIN
     INSERT OR REPLACE INTO desktop_fact_deletions (filing_id, deleted_at)
     VALUES (OLD.filing_id, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
   END`,
];

/* Run after Cade's schema exists: the trigger is on Cade's tax_facts table. */
export async function ensureFactDeletionLog(): Promise<void> {
  for (const sql of FACT_DELETION_SCHEMA) await getAppDb().execute(sql);
}

/* A deleted return also deletes its facts, so its row goes last. */
export async function forgetFactDeletions(filingId: string): Promise<void> {
  await getAppDb().execute({
    sql: `DELETE FROM desktop_fact_deletions WHERE filing_id = ?`,
    args: [filingId],
  });
}

/*
 * The newest write of a fact, an assumption or a decision of the filing: the inputs a PDF
 * is made from. These tables are append-only. A review re-stamps a decision's verdict
 * (verdict_at), never its created_at, so a review does not count as a change; neither do
 * open questions, upload cards or chat messages, which live in other tables.
 */
async function latestAnswerAt(filingId: string): Promise<string | null> {
  const res = await getAppDb().execute({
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

/* The last time an answer of this return was written or deleted; null with no answers. */
export async function inputsChangedAt(filingId: string): Promise<string | null> {
  const [written, deletions] = await Promise.all([
    latestAnswerAt(filingId),
    getAppDb().execute({
      sql: `SELECT deleted_at FROM desktop_fact_deletions WHERE filing_id = ?`,
      args: [filingId],
    }),
  ]);
  const deletedAt = deletions.rows[0]?.deleted_at;
  const deleted = deletedAt == null ? null : String(deletedAt);
  if (written === null || deleted === null) return written ?? deleted;
  return Date.parse(deleted) > Date.parse(written) ? deleted : written;
}

/* The name of a PDF filled in Forms: like the stamp on its pages, it says when the return is not ready. */
export function draftFilename(
  summary: Pick<EngineEvaluationSummary, "taxYear" | "readyToFile">,
  formId: string,
): string {
  return `${summary.taxYear}-${formId}${summary.readyToFile ? "" : "-unfinished"}.pdf`;
}

/* The note under a filled PDF that is not the current return; null for a current one. */
export function draftNote(
  document: UserDocumentRecord,
  forms: SerializedFormSummary[],
  changedAt: string | null,
): string | null {
  if (document.category !== "drafts") return null;
  const form = forms.find((candidate) => candidate.shortId === document.formId);
  if (form?.notFiling) return "This form is no longer on your return.";
  const outOfDate = changedAt !== null && Date.parse(changedAt) > Date.parse(document.createdAt);
  return outOfDate ? "Your answers changed after this file was made. Fill the form again." : null;
}
