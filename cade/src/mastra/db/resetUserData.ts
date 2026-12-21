import { cade } from "../agents/cade";
import { asNum, asStr, ensureAppSchema, getAppDb } from "./appDb";
import { deleteBlob } from "./blobStore";

/* Keeps filings and filing_members on purpose: a reset empties the filing, not removes it. */

export interface PerUserResetResult {
  domainRowsDeleted: number;
  mastraThreadsDeleted: number;
  documentsDeleted: number;
}

const TABLES = [
  "tax_facts",
  "assumptions",
  "open_questions",
  "ai_decisions",
  "user_documents",
  "requested_actions",
  "review_run_steps",
  "review_runs",
] as const;

/* Deletes only the caller's data: every query scopes by user_id explicitly. */
export async function resetCurrentUserData(userId: string): Promise<PerUserResetResult> {
  await ensureAppSchema();
  const db = getAppDb();

  /* Read the storage paths BEFORE the row deletes, or the blobs are orphaned. */
  const docPaths = await db.execute({
    sql: `SELECT storage_path FROM user_documents WHERE user_id = ?`,
    args: [userId],
  });
  const storagePaths = docPaths.rows.map((row) => asStr(row.storage_path));

  const counts: Record<string, number> = {};
  for (const table of TABLES) {
    const res = await db.execute({
      sql: `DELETE FROM ${table} WHERE user_id = ?`,
      args: [userId],
    });
    counts[table] = asNum(res.rowsAffected);
  }

  await Promise.all(storagePaths.map((storagePath) => deleteBlob(storagePath)));

  /* Memory.deleteThread, not raw SQL: Mastra owns the cascade (messages, memory, vectors). */
  let mastraThreadsDeleted = 0;
  const memory = await cade.getMemory();
  if (memory) {
    const { threads } = await memory.listThreads({
      filter: { resourceId: userId },
      perPage: false,
    });
    await Promise.all(threads.map((thread) => memory.deleteThread(thread.id)));
    mastraThreadsDeleted = threads.length;
  }

  /*
   * The vault goes last, after the threads: a thread shows the model its old
   * messages with tokens in them. If a reset stopped between the two with the
   * vault already empty, the next number typed would take [SSN-1] again and the
   * old messages would name the wrong person. A reset that stops before this
   * line leaves every token meaning what it meant.
   */
  await db.execute({ sql: `DELETE FROM id_vault WHERE user_id = ?`, args: [userId] });

  return {
    domainRowsDeleted:
      counts.tax_facts +
      counts.assumptions +
      counts.open_questions +
      counts.ai_decisions +
      counts.requested_actions +
      counts.review_run_steps +
      counts.review_runs,
    mastraThreadsDeleted,
    documentsDeleted: counts.user_documents,
  };
}
