import { CanonToolError, groundCanon } from "../../canon/client";
import { ALL_JURISDICTIONS } from "../../canon/jurisdictions";
import type { GroundResult } from "../../canon/schemas";
import { getDecisionById, setDecisionVerdict, type AIDecisionRow } from "../../db/aiDecisions";
import type { Scope } from "../../db/appDb";
import { createTokenizer } from "../../db/idVault";
import {
  completeReviewRun,
  insertReviewRun,
  recordReviewStep,
  setDecisionLatestRunId,
} from "../../db/reviewRuns";
import { listFactsByKeys, noteQuestion } from "../../db/taxFacts";
import { quoted } from "../../redact/idResolve";
import { stopIfHeldIdsRemain } from "../../redact/outboundCheck";
import { isReadHere, stopOnLocalReading } from "../../redact/setting";
import { workSignal } from "../../returnWork";
import { noteConflictQuestion } from "./conflictQuestion";
import { decisionJurisdictions } from "./jurisdictions";
import type { OpenReview, ReviewDecisionOutput, ReviewVerdict } from "./schemas";

type LoggedStep = Pick<
  Parameters<typeof recordReviewStep>[1],
  "iteration" | "stepKind" | "input" | "output" | "durationMs"
>;

const logStep = (scope: Scope, runId: string, step: LoggedStep) =>
  recordReviewStep(scope, { id: crypto.randomUUID(), runId, ...scope, ...step });

const groundedDecision = (row: AIDecisionRow): OpenReview["decision"] => ({
  taxYear: row.taxYear,
  decisionKey: row.decisionKey,
  decision: row.decision,
  rationale: row.rationale,
  confidence: row.confidence,
  dissentingConsiderations: row.dissentingConsiderations,
  supportingFactKeys: row.supportingFactKeys,
});

/** Loads the decision and the facts it cites, and opens the review's run. */
export async function openReview(scope: Scope, decisionId: string): Promise<OpenReview> {
  const t0 = Date.now();
  const row = await getDecisionById(scope, decisionId);
  if (!row) throw new Error(`init: no ai_decision with id ${decisionId}`);

  const reviewRunId = crypto.randomUUID();
  await insertReviewRun(scope, { id: reviewRunId, decisionId: row.id, ...scope });
  await setDecisionLatestRunId(scope, row.id, reviewRunId);

  const facts = await listFactsByKeys(scope, row.taxYear, row.supportingFactKeys);
  /* Code picks the libraries from the decision key; the model never names one. */
  const searched = decisionJurisdictions(row.decisionKey, row.taxYear);
  const review: OpenReview = {
    decisionId,
    reviewRunId,
    decisionKey: row.decisionKey,
    decision: groundedDecision(row),
    facts: facts.map(({ key, category, value, sourceNote }) => ({
      key,
      category,
      value,
      sourceNote,
    })),
    jurisdictions: searched.jurisdictions,
  };

  await logStep(scope, reviewRunId, {
    iteration: 0, // before the first iteration
    stepKind: "init",
    input: { decisionId, ...scope },
    /* The step log keeps the jurisdictions asked for and the rule that chose them: no new column. */
    output: {
      decision: review.decision,
      facts: review.facts,
      jurisdictions: searched.jurisdictions,
      jurisdictionRule: searched.rule,
    },
    durationMs: Date.now() - t0,
  });
  return review;
}

/* Canon's judges run on a hosted model too: with local reading on they get the tokens Cade's model sees. */
async function shownToCanon(scope: Scope, review: OpenReview): Promise<OpenReview> {
  if (!isReadHere()) return review;
  const { decision, facts } = review;
  const shown = await (await createTokenizer(scope)).deep({ decision, facts });
  await stopIfHeldIdsRemain(shown, scope);
  return { ...review, ...shown };
}

/** Canon's verdict. The log of his steps is kept, also when his run failed. */
export async function groundReview(scope: Scope, review: OpenReview): Promise<GroundResult> {
  const { reviewRunId } = review;
  const deleted = workSignal(scope.filingId);
  const changed = stopOnLocalReading();
  const signal = changed ? AbortSignal.any([deleted, changed]) : deleted;
  const { decision, facts, jurisdictions } = await shownToCanon(scope, review);
  signal.throwIfAborted();
  const reply = await groundCanon({ decision, facts, jurisdictions }, signal);
  const run = changed ? reply : await quoted(scope, reply);
  for (const { iteration, kind, input, output, durationMs } of run.log.steps)
    await logStep(scope, reviewRunId, { iteration, stepKind: kind, input, output, durationMs });
  if (run.status === "failed") throw new CanonToolError(`Canon ground: ${run.error}`);
  const { status: _status, ...ground } = run;
  return ground;
}

/* Without an open question, a non-accurate verdict sits unread and Cade never circles back. */
async function noteFollowUpQuestion(
  scope: Scope,
  review: OpenReview,
  ground: GroundResult,
): Promise<string | undefined> {
  const prompts: Partial<Record<ReviewVerdict, { question: string; context: string | undefined }>> =
    {
      needs_more_facts: {
        question: `Confirm the basis for decision \`${review.decisionKey}\` — review couldn't ground it.`,
        context: ground.whatsMissing,
      },
      inaccurate: {
        question: `Revisit decision \`${review.decisionKey}\` with the user — review found it conflicts with the evidence.`,
        context: ground.reason,
      },
    };
  const followUp = prompts[ground.verdict];
  if (!followUp) return undefined;

  const openQuestionId = crypto.randomUUID();
  await noteQuestion(scope, {
    id: openQuestionId,
    userId: scope.userId,
    filingId: scope.filingId,
    question: followUp.question,
    context: followUp.context,
    decisionId: review.decisionId,
  });
  return openQuestionId;
}

/** Stamps the verdict, writes the questions it leaves, and closes the run. */
export async function finalizeReview(
  scope: Scope,
  review: OpenReview,
  ground: GroundResult,
): Promise<ReviewDecisionOutput> {
  const t0 = Date.now();
  const { decisionId, decisionKey, reviewRunId } = review;
  const { verdict, reason, citations, iterationCount } = ground;
  const cited = citations.length > 0 ? citations : null;
  await setDecisionVerdict(scope, decisionId, verdict, reason, cited);

  const openQuestionId = await noteFollowUpQuestion(scope, review, ground);
  /* A fake Canon in tests may leave the field out. */
  const conflictQuestionId = await noteConflictQuestion(scope, review, ground.conflicts ?? []);

  await completeReviewRun(scope, {
    id: reviewRunId,
    status: "completed",
    finalVerdict: verdict,
    iterationCount,
    durationMs: Date.now() - t0, // this step only; each step's own time is in review_run_steps
  });

  const output: ReviewDecisionOutput = {
    decisionId,
    reviewRunId,
    iterationCount,
    riskTier: ground.riskTier,
    finalVerdict: verdict,
    reason,
    citations,
    /* A fake Canon in tests may leave the field out. */
    jurisdictions: ground.jurisdictions ?? [...ALL_JURISDICTIONS],
    ...(openQuestionId ? { openQuestionId } : {}),
    ...(conflictQuestionId ? { conflictQuestionId } : {}),
    ...(ground.whatsMissing ? { whatsMissing: ground.whatsMissing } : {}),
  };
  await logStep(scope, reviewRunId, {
    iteration: iterationCount,
    stepKind: "finalize",
    input: { decisionId, decisionKey },
    output,
    durationMs: Date.now() - t0,
  });
  return output;
}
