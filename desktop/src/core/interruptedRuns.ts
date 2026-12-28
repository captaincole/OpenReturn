/*
 * A review, an Ask answer or the reading of a document runs in the app's page, so closing the
 * app stops it and its row would say "running" forever. At startup each such row is closed: a
 * decision goes back in line for its review (review_unreached), and a question or a document
 * shows that it was interrupted.
 */
import { getAppDb } from "../../../cade/src/db/appDb";

const WHY = "The app closed before this finished.";

export async function settleInterruptedRuns(): Promise<void> {
  await getAppDb().batch(
    [
      {
        sql: `UPDATE ai_decisions SET verdict = 'review_unreached', verdict_reason = ?
              WHERE verdict = 'pending'`,
        args: [WHY],
      },
      {
        sql: `UPDATE review_runs SET status = 'failed', error = ? WHERE status = 'running'`,
        args: [WHY],
      },
      {
        sql: `UPDATE ask_turns SET status = 'failed', error = ? WHERE status = 'running'`,
        args: [`${WHY} Ask again.`],
      },
      {
        sql: `UPDATE shelf_documents SET status = 'failed', error = ? WHERE status = 'reading'`,
        args: [WHY],
      },
      {
        sql: `UPDATE trace_turns SET status = 'failed', error = ? WHERE status = 'running'`,
        args: [WHY],
      },
    ],
    "write",
  );
}
