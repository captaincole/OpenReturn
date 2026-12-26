import { useEffect, useState } from "react";
import { enqueueReview } from "../../../../cade/src/mastra/workflows/reviewDecision";
import type {
  FilingRecord,
  FilingStore,
  ReviewRunRecord,
  StoredDecisionRow,
} from "../../core/filingStore";

/** Canon's reviews of the selected decision, and a new one on demand. */
export function useDecisionReview(
  store: FilingStore,
  filing: FilingRecord | null,
  selectedDecision: StoredDecisionRow | null,
  onMutated: () => Promise<void>,
) {
  const [reviewRuns, setReviewRuns] = useState<ReviewRunRecord[]>([]);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    if (!selectedDecision) {
      setReviewRuns([]);
      return;
    }
    let active = true;
    void store.getReviewRuns(selectedDecision.id).then((runs) => {
      if (active) setReviewRuns(runs);
    });
    return () => {
      active = false;
    };
  }, [store, selectedDecision]);

  /* A review on demand: the same queue that a new decision goes in. */
  async function triggerCanonReview() {
    if (!selectedDecision || !filing || reviewing) return;
    setReviewing(true);
    try {
      const scope = { userId: filing.ownerId, filingId: filing.id };
      await enqueueReview(scope, selectedDecision.id);
      await onMutated();
    } catch {
      /* Already in the queue: its own run stamps the decision. */
    } finally {
      setReviewing(false);
    }
  }

  return { reviewRuns, reviewing, triggerCanonReview };
}
