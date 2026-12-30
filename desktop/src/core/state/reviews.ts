/* Canon's reviews of the decisions: the log of each, and the ones a person asked for. */
import { enqueueReview } from "../../../../cade/src/workflows/reviewDecision";
import type { FilingRecord, FilingStore, ReviewRunRecord } from "../filingStore";
import type { DatabaseWrites } from "./databaseWrites";
import { StateCell, type Readable } from "./readable";
import { savedByKey, savedState } from "./rereading";

export class Reviews {
  private readonly askedCell = new StateCell<ReadonlySet<string>>(new Set());
  /** The decisions whose review a person asked for, until it ends. */
  readonly asked: Readable<ReadonlySet<string>> = this.askedCell;
  /** The reviews of one decision, the newest first. */
  readonly of: (decisionId: string) => Readable<ReviewRunRecord[]>;

  constructor(store: FilingStore, writes: DatabaseWrites) {
    const runs = savedByKey((decisionId) =>
      savedState<ReviewRunRecord[]>({
        what: "reviews",
        writes,
        tables: ["review_runs", "review_run_steps"],
        nothing: [],
        read: () => store.getReviewRuns(decisionId),
      }),
    );
    this.of = (decisionId) => runs(decisionId).state;
  }

  /** Puts the decision in the same queue that a new decision goes in. */
  async request(filing: FilingRecord, decisionId: string): Promise<void> {
    if (this.askedCell.get().has(decisionId)) return;
    this.askedCell.update((asked) => new Set(asked).add(decisionId));
    try {
      await enqueueReview({ userId: filing.ownerId, filingId: filing.id }, decisionId);
    } catch {
      /* Already in the queue: its own run stamps the decision. */
    } finally {
      this.askedCell.update((asked) => new Set([...asked].filter((id) => id !== decisionId)));
    }
  }
}
