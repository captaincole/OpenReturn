import { errorMessage, isCanonUnreachable } from "../../canon/client";
import { listDecisions, setDecisionVerdict } from "../../db/aiDecisions";
import type { Scope } from "../../db/appDb";
import { completeReviewRun } from "../../db/reviewRuns";
import type { ReviewDecisionOutput } from "./schemas";
import { finalizeReview, groundReview, openReview } from "./steps";

export type { ReviewDecisionOutput };

/*
 * Opens the run, has Canon ground the decision, and stamps the verdict; the judges run in
 * Canon. Never throws: a failure stamps review_unreached (Canon never got the call; retried
 * later) or review_failed (the review ran and broke; a retry would likely break again).
 */
export async function reviewDecision(
  scope: Scope,
  decisionId: string,
): Promise<ReviewDecisionOutput> {
  /* Empty until the run is open: before that only ai_decisions is stamped. */
  let reviewRunId = "";
  try {
    const review = await openReview(scope, decisionId);
    reviewRunId = review.reviewRunId;
    return await finalizeReview(scope, review, await groundReview(scope, review));
  } catch (err) {
    const out = failureOutput(decisionId, reviewRunId, err);
    await recordReviewFailure(scope, out);
    return out;
  }
}

/* One at a time: the judges share one model, so parallel reviews time out together. */

let queue: Promise<unknown> = Promise.resolve();
const queued = new Set<string>();

export function enqueueReview(scope: Scope, decisionId: string): Promise<ReviewDecisionOutput> {
  if (queued.has(decisionId)) {
    return Promise.reject(new Error(`review-decision: ${decisionId} is already queued`));
  }
  queued.add(decisionId);
  const run = queue.then(
    () => reviewDecision(scope, decisionId),
    () => reviewDecision(scope, decisionId),
  );
  queue = run.finally(() => queued.delete(decisionId));
  return run;
}

/*
 * `except` leaves out the review that just ran: a timed-out call may still run in Canon,
 * and a resend would put two grounds on the judges' model at once.
 */
export async function retryUnreachedReviews(
  scope: Scope,
  except?: string,
): Promise<ReviewDecisionOutput[]> {
  const unreached = await listDecisions(scope, { verdict: "review_unreached" });
  const runs = unreached
    .filter((decision) => decision.id !== except && !queued.has(decision.id))
    .map((decision) => enqueueReview(scope, decision.id));
  return Promise.all(runs);
}

/* An unreached review is no evidence Canon is back, so it starts no sweep. */
export function retryAfter(scope: Scope, out: ReviewDecisionOutput): Promise<unknown> {
  if (out.finalVerdict === "review_unreached") return Promise.resolve();
  return retryUnreachedReviews(scope, out.decisionId);
}

function failureOutput(
  decisionId: string,
  reviewRunId: string,
  err: unknown,
): ReviewDecisionOutput {
  return {
    decisionId,
    reviewRunId,
    iterationCount: 0,
    riskTier: null,
    finalVerdict: isCanonUnreachable(err) ? "review_unreached" : "review_failed",
    reason: errorMessage(err),
    citations: [],
  };
}

/*
 * Best-effort failure recording: stamp the decision row and, when one was
 * opened, the review_runs row, so Cade (and the trace log) see why
 * the run failed. Each write is its own try: the original error is what
 * matters.
 */
async function recordReviewFailure(scope: Scope, out: ReviewDecisionOutput): Promise<void> {
  try {
    await setDecisionVerdict(scope, out.decisionId, out.finalVerdict, out.reason, null);
  } catch {
    /* swallow — the original error is what matters */
  }
  if (!out.reviewRunId) return;
  try {
    await completeReviewRun(scope, {
      id: out.reviewRunId,
      status: "failed",
      finalVerdict: out.finalVerdict,
      iterationCount: 0,
      durationMs: 0,
      error: out.reason,
    });
  } catch {
    /* swallow */
  }
}
