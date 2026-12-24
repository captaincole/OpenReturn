import { useEffect, useState } from "react";
import { enqueueReview } from "../../../cade/src/mastra/workflows/reviewDecision";
import type {
  FilingRecord,
  FilingStore,
  OpenQuestionRecord,
  ReviewRunRecord,
  StoredDecisionRow,
} from "../core/filingStore";
import type { PlanItem } from "../core/memory";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { NavSection } from "./App";
import { formatMoney, formatValuePreview, verdictMeta } from "./format";
import { LawCitation } from "./LawCitation";

export function InspectorPane(props: {
  section: NavSection;
  store: FilingStore;
  filing: FilingRecord | null;
  summary: EngineEvaluationSummary | null;
  plan: PlanItem[];
  openQuestions: OpenQuestionRecord[];
  decisions: StoredDecisionRow[];
  selectedDecisionId: string | null;
  selectedFormId: string;
  /** Canon has a judge model and the reference library. */
  canonReady: boolean;
  onOpenLaw: (blockId: string) => void;
  onMutated: () => Promise<void>;
}) {
  const {
    section,
    store,
    filing,
    summary,
    plan,
    openQuestions,
    decisions,
    selectedDecisionId,
    selectedFormId,
    canonReady,
    onOpenLaw,
    onMutated,
  } = props;

  const [reviewRuns, setReviewRuns] = useState<ReviewRunRecord[]>([]);
  const [reviewing, setReviewing] = useState(false);

  const selectedDecision =
    decisions.find((decision) => decision.id === selectedDecisionId) ?? decisions[0] ?? null;

  useEffect(() => {
    if (!selectedDecision) {
      setReviewRuns([]);
      return;
    }
    void store.getReviewRuns(selectedDecision.id).then(setReviewRuns);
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

  /* Context 1: Ledger Decision Canon Audit Inspector */
  if (section === "ledger" && selectedDecision) {
    const badge = verdictMeta(selectedDecision.verdict);
    return (
      <aside
        className="flex w-88 shrink-0 flex-col overflow-y-auto border-l p-5"
        style={{ background: "var(--bg-inspector)" }}
      >
        <div className="mb-4 flex items-center justify-between">
          <span
            className="text-[12px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Decision Inspector
          </span>
          <span
            className="rounded-md px-2 py-0.5 text-[12px] font-medium"
            style={{ background: badge.bg, color: badge.fg }}
          >
            {badge.label}
          </span>
        </div>

        <div className="space-y-4 text-[14px]">
          <div>
            <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
              Key
            </div>
            <div className="mt-0.5 font-mono text-[13px] font-medium break-all">
              {selectedDecision.decisionKey}
            </div>
          </div>
          <div>
            <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
              Value
            </div>
            <div className="mt-0.5 font-semibold">
              {formatValuePreview(selectedDecision.decision)}
            </div>
          </div>
          <div>
            <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
              Cade Rationale
            </div>
            <div className="mt-0.5 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {selectedDecision.rationale}
            </div>
          </div>
          {selectedDecision.verdictReason && (
            <div className="rounded-xl border p-3.5" style={{ background: "var(--bg-canvas)" }}>
              <div
                className="text-[11.5px] font-semibold uppercase"
                style={{ color: "var(--accent-fg)" }}
              >
                Canon Verdict Note
              </div>
              <div className="mt-1 text-[13.5px] leading-relaxed">
                {selectedDecision.verdictReason}
              </div>
              {selectedDecision.authorityCitations?.map((citation) => (
                <div
                  key={citation.blockId}
                  className="mt-2 border-t pt-2 text-[13px] leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {citation.quote && <div>&ldquo;{citation.quote}&rdquo;</div>}
                  <div className="font-mono text-[11.5px] break-all">
                    <LawCitation blockId={citation.blockId} onOpen={onOpenLaw}>
                      {citation.blockId}
                    </LawCitation>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={() => void triggerCanonReview()}
            disabled={reviewing || !canonReady || selectedDecision.verdict === "pending"}
            className="desktop-btn desktop-btn-primary w-full"
          >
            {reviewing ? "Running Canon Audit…" : "Run Canon Grounding Review"}
          </button>

          {reviewRuns.length > 0 && (
            <div className="space-y-2.5 border-t pt-4">
              <div
                className="text-[12px] font-semibold tracking-wider uppercase"
                style={{ color: "var(--text-tertiary)" }}
              >
                Audit Trail
              </div>
              {reviewRuns[0].steps.map((step) => (
                <div
                  key={step.id}
                  className="rounded-lg border p-3 font-mono text-[12px]"
                  style={{ background: "var(--bg-canvas)" }}
                >
                  <div className="flex justify-between font-semibold">
                    <span>{step.stepKind}</span>
                    <span style={{ color: "var(--text-tertiary)" }}>{step.durationMs} ms</span>
                  </div>
                  <div
                    className="mt-1 line-clamp-4 break-all"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {JSON.stringify(step.output)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    );
  }

  /* Context 2: Forms Inspector */
  if (section === "forms") {
    const form = summary?.forms.find((form) => form.formId === selectedFormId);
    return (
      <aside
        className="flex w-88 shrink-0 flex-col overflow-y-auto border-l p-5"
        style={{ background: "var(--bg-inspector)" }}
      >
        <div
          className="mb-4 text-[12px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          Form Inspector
        </div>
        {form ? (
          <div className="space-y-4 text-[14px]">
            <div>
              <div className="text-[15px] font-semibold">{form.title}</div>
              <div
                className="mt-0.5 font-mono text-[12.5px]"
                style={{ color: "var(--text-tertiary)" }}
              >
                {form.formId} · {form.relativeDir}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border p-3.5" style={{ background: "var(--bg-canvas)" }}>
                <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                  Populated
                </div>
                <div className="mt-0.5 text-[22px] font-bold tabular-nums">
                  {form.populatedFieldCount}
                </div>
              </div>
              <div className="rounded-xl border p-3.5" style={{ background: "var(--bg-canvas)" }}>
                <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                  Blocked
                </div>
                <div className="mt-0.5 text-[22px] font-bold tabular-nums">
                  {form.blockedFieldCount}
                </div>
              </div>
            </div>
            {form.mustFileReason && (
              <div className="rounded-xl border p-3.5" style={{ background: "var(--bg-canvas)" }}>
                <div
                  className="text-[11.5px] font-semibold uppercase"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Filing Rule
                </div>
                <div
                  className="mt-1 text-[13.5px] leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {form.mustFileReason}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
            Select a form to inspect.
          </div>
        )}
      </aside>
    );
  }

  /* Default Inspector (Cade Chat / Deductions): Live Tax Picture + Plan + Pending */
  const money = summary?.money;
  const activeQuestions = openQuestions.filter((question) => question.status === "open");

  return (
    <aside
      className="flex w-84 shrink-0 flex-col gap-6 overflow-y-auto border-l p-5"
      style={{ background: "var(--bg-inspector)" }}
    >
      <div>
        <div
          className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          Live Tax Picture
        </div>
        <div
          className="divide-y rounded-xl border text-[14px]"
          style={{ background: "var(--bg-canvas)" }}
        >
          <div className="flex justify-between px-3.5 py-2.5">
            <span style={{ color: "var(--text-secondary)" }}>Federal Wages</span>
            <span className="font-semibold tabular-nums">{formatMoney(money?.wages)}</span>
          </div>
          <div className="flex justify-between px-3.5 py-2.5">
            <span style={{ color: "var(--text-secondary)" }}>
              {money?.federalOwed && money.federalOwed > 0 ? "Federal Owed" : "Federal Refund"}
            </span>
            <span
              className="font-bold tabular-nums"
              style={{
                color:
                  money?.federalOwed && money.federalOwed > 0
                    ? "var(--warning-fg)"
                    : "var(--positive-fg)",
              }}
            >
              {formatMoney(
                money?.federalOwed && money.federalOwed > 0
                  ? money.federalOwed
                  : money?.federalRefund,
              )}
            </span>
          </div>
          <div className="flex justify-between px-3.5 py-2.5">
            <span style={{ color: "var(--text-secondary)" }}>
              {money?.caOwed && money.caOwed > 0 ? "California Owed" : "California Refund"}
            </span>
            <span
              className="font-bold tabular-nums"
              style={{
                color:
                  money?.caOwed && money.caOwed > 0 ? "var(--warning-fg)" : "var(--positive-fg)",
              }}
            >
              {formatMoney(money?.caOwed && money.caOwed > 0 ? money.caOwed : money?.caRefund)}
            </span>
          </div>
        </div>
      </div>

      {/* Rolling Plan */}
      <div>
        <div
          className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          Cade&apos;s Plan
        </div>
        {plan.length === 0 ? (
          <div className="text-[13.5px]" style={{ color: "var(--text-tertiary)" }}>
            No active steps in working memory.
          </div>
        ) : (
          <ul className="space-y-2 text-[13.5px]">
            {plan.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border px-3 py-2.5"
                style={{ background: "var(--bg-canvas)" }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono text-[11px] font-semibold uppercase"
                    style={{
                      color:
                        item.status === "done"
                          ? "var(--positive-fg)"
                          : item.status === "doing"
                            ? "var(--accent-fg)"
                            : "var(--text-tertiary)",
                    }}
                  >
                    {item.status}
                  </span>
                  <span className={item.status === "done" ? "line-through opacity-60" : ""}>
                    {item.title}
                  </span>
                </div>
                {item.note && (
                  <div className="mt-1 text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
                    {item.note}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pending Engine Inputs */}
      {summary && (summary.pendingFacts.length > 0 || summary.pendingDecisions.length > 0) && (
        <div>
          <div
            className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Still Needed ({summary.pendingFactCount + summary.pendingDecisionCount})
          </div>
          <div className="space-y-1.5 font-mono text-[12px]">
            {summary.pendingDecisions.slice(0, 5).map((decision) => (
              <div key={decision} className="truncate" style={{ color: "var(--warning-fg)" }}>
                • {decision}
              </div>
            ))}
            {summary.pendingFacts.slice(0, 8).map((fact) => (
              <div key={fact} className="truncate" style={{ color: "var(--text-secondary)" }}>
                • {fact}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Why an unfinished return has no result */}
      {summary && summary.notHandled.length > 0 && (
        <div>
          <div
            className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Why There Is No Result ({summary.notHandled.length})
          </div>
          <div className="space-y-2 text-[13.5px]">
            {summary.notHandled.map((gap) => (
              <div
                key={gap.reason}
                className="rounded-lg border px-3 py-2.5 break-words"
                style={{ background: "var(--warning-bg)", color: "var(--warning-fg)" }}
              >
                {gap.reason}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Open questions. The upload cards are in the conversation that asked (UploadCards). */}
      {activeQuestions.length > 0 && (
        <div>
          <div
            className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Open Questions ({activeQuestions.length})
          </div>
          <div className="space-y-2 text-[13.5px]">
            {activeQuestions.map((oq) => (
              <div
                key={oq.id}
                className="rounded-lg border px-3 py-2.5"
                style={{ background: "var(--warning-bg)", color: "var(--warning-fg)" }}
              >
                {oq.question}
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
