import { useEffect, useState } from "react";
import { runGroundDecision } from "../core/canon";
import type {
  FilingRecord,
  FilingStore,
  OpenQuestionRecord,
  RequestedActionRecord,
  ReviewRunRecord,
  StoredDecisionRow,
} from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { PlanItem } from "../core/memory";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import type { NavSection } from "./App";
import { formatMoney, formatValuePreview, verdictMeta } from "./format";

export function InspectorPane(props: {
  section: NavSection;
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord | null;
  summary: EngineEvaluationSummary | null;
  plan: PlanItem[];
  openQuestions: OpenQuestionRecord[];
  requestedActions: RequestedActionRecord[];
  decisions: StoredDecisionRow[];
  selectedDecisionId: string | null;
  selectedFormId: string;
  judgeModel: ModelConfig;
  onMutated: () => Promise<void>;
}) {
  const {
    section,
    kernel,
    store,
    filing,
    summary,
    plan,
    openQuestions,
    requestedActions,
    decisions,
    selectedDecisionId,
    selectedFormId,
    judgeModel,
    onMutated,
  } = props;

  const [reviewRuns, setReviewRuns] = useState<ReviewRunRecord[]>([]);
  const [reviewing, setReviewing] = useState(false);

  const selectedDecision =
    decisions.find((d) => d.id === selectedDecisionId) ?? decisions[0] ?? null;

  useEffect(() => {
    if (!selectedDecision) {
      setReviewRuns([]);
      return;
    }
    void store.getReviewRuns(selectedDecision.id).then(setReviewRuns);
  }, [store, selectedDecision]);

  async function triggerCanonReview() {
    if (!selectedDecision || !filing || reviewing) return;
    setReviewing(true);
    try {
      const facts = await store.listFacts(filing.id);
      const summaryText = facts
        .slice(0, 20)
        .map((f) => `${f.key} = ${JSON.stringify(f.value)}`)
        .join("\n");
      await runGroundDecision({
        kernel,
        store,
        judgeModel,
        filingId: filing.id,
        decisionId: selectedDecision.id,
        decisionKey: selectedDecision.decisionKey,
        decisionValue: selectedDecision.decision,
        rationale: selectedDecision.rationale,
        supportingFactsSummary: summaryText,
      });
      await onMutated();
      setReviewRuns(await store.getReviewRuns(selectedDecision.id));
    } finally {
      setReviewing(false);
    }
  }

  /* Context 1: Ledger Decision Canon Audit Inspector */
  if (section === "ledger" && selectedDecision) {
    const badge = verdictMeta(selectedDecision.verdict);
    return (
      <aside
        className="flex w-80 shrink-0 flex-col overflow-y-auto border-l p-4"
        style={{ background: "var(--bg-inspector)" }}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            Decision Inspector
          </span>
          <span
            className="rounded px-1.5 py-0.5 text-[10.5px] font-medium"
            style={{ background: badge.bg, color: badge.fg }}
          >
            {badge.label}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              Key
            </div>
            <div className="font-mono text-[11.5px] font-medium">{selectedDecision.decisionKey}</div>
          </div>
          <div>
            <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              Value
            </div>
            <div className="font-medium">{formatValuePreview(selectedDecision.decision)}</div>
          </div>
          <div>
            <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              Cade Rationale
            </div>
            <div className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {selectedDecision.rationale}
            </div>
          </div>
          {selectedDecision.verdictReason && (
            <div className="rounded-md border p-2.5" style={{ background: "var(--bg-canvas)" }}>
              <div className="text-[10.5px] font-semibold uppercase" style={{ color: "var(--accent-fg)" }}>
                Canon Verdict Note
              </div>
              <div className="mt-1 text-[11.5px] leading-relaxed">
                {selectedDecision.verdictReason}
              </div>
            </div>
          )}

          <button
            onClick={() => void triggerCanonReview()}
            disabled={reviewing}
            className="desktop-btn desktop-btn-primary w-full"
          >
            {reviewing ? "Running Canon Audit…" : "Run Canon Grounding Review"}
          </button>

          {reviewRuns.length > 0 && (
            <div className="space-y-2 border-t pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
                Audit Trail ({reviewRuns[0].durationMs} ms)
              </div>
              {reviewRuns[0].steps.map((step) => (
                <div
                  key={step.id}
                  className="rounded-md border p-2 font-mono text-[10.5px]"
                  style={{ background: "var(--bg-canvas)" }}
                >
                  <div className="flex justify-between font-semibold">
                    <span>{step.stepKind}</span>
                    <span style={{ color: "var(--text-tertiary)" }}>{step.durationMs} ms</span>
                  </div>
                  <div className="mt-1 line-clamp-4 break-all" style={{ color: "var(--text-secondary)" }}>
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
    const form = summary?.forms.find((f) => f.formId === selectedFormId);
    return (
      <aside
        className="flex w-80 shrink-0 flex-col overflow-y-auto border-l p-4"
        style={{ background: "var(--bg-inspector)" }}
      >
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
          Form Inspector
        </div>
        {form ? (
          <div className="space-y-3 text-xs">
            <div>
              <div className="font-semibold">{form.title}</div>
              <div className="font-mono text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                {form.formId} · {form.relativeDir}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-md border p-2.5" style={{ background: "var(--bg-canvas)" }}>
                <div className="text-[10.5px]" style={{ color: "var(--text-tertiary)" }}>
                  Populated
                </div>
                <div className="tabular-nums text-base font-semibold">
                  {form.populatedFieldCount}
                </div>
              </div>
              <div className="rounded-md border p-2.5" style={{ background: "var(--bg-canvas)" }}>
                <div className="text-[10.5px]" style={{ color: "var(--text-tertiary)" }}>
                  Blocked
                </div>
                <div className="tabular-nums text-base font-semibold">{form.blockedFieldCount}</div>
              </div>
            </div>
            {form.mustFileReason && (
              <div className="rounded-md border p-2.5" style={{ background: "var(--bg-canvas)" }}>
                <div className="text-[10.5px] font-semibold uppercase" style={{ color: "var(--text-tertiary)" }}>
                  Filing Rule
                </div>
                <div className="mt-1 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {form.mustFileReason}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs" style={{ color: "var(--text-tertiary)" }}>
            Select a form to inspect.
          </div>
        )}
      </aside>
    );
  }

  /* Default Inspector (Overview / Cade Chat / Deductions): Live Tax Picture + Plan + Pending */
  const money = summary?.money;
  const activeQuestions = openQuestions.filter((q) => q.status === "open");
  const activeActions = requestedActions.filter((a) => a.status === "open");

  return (
    <aside
      className="flex w-76 shrink-0 flex-col gap-5 overflow-y-auto border-l p-4"
      style={{ background: "var(--bg-inspector)" }}
    >
      <div>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
          Live Tax Picture
        </div>
        <div className="divide-y rounded-lg border text-xs" style={{ background: "var(--bg-canvas)" }}>
          <div className="flex justify-between px-3 py-2">
            <span style={{ color: "var(--text-secondary)" }}>Federal Wages</span>
            <span className="tabular-nums font-medium">{formatMoney(money?.wages)}</span>
          </div>
          <div className="flex justify-between px-3 py-2">
            <span style={{ color: "var(--text-secondary)" }}>
              {money?.federalOwed && money.federalOwed > 0 ? "Federal Owed" : "Federal Refund"}
            </span>
            <span
              className="tabular-nums font-semibold"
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
          <div className="flex justify-between px-3 py-2">
            <span style={{ color: "var(--text-secondary)" }}>
              {money?.caOwed && money.caOwed > 0 ? "California Owed" : "California Refund"}
            </span>
            <span
              className="tabular-nums font-semibold"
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
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
          Cade&apos;s Plan
        </div>
        {plan.length === 0 ? (
          <div className="text-xs" style={{ color: "var(--text-tertiary)" }}>
            No active steps in working memory.
          </div>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {plan.map((item) => (
              <li
                key={item.id}
                className="rounded-md border px-2.5 py-2"
                style={{ background: "var(--bg-canvas)" }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono text-[10px] uppercase"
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
                  <div className="mt-0.5 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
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
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            Still Needed ({summary.pendingFactCount + summary.pendingDecisionCount})
          </div>
          <div className="space-y-1 font-mono text-[10.5px]">
            {summary.pendingDecisions.slice(0, 5).map((k) => (
              <div key={k} className="truncate" style={{ color: "var(--warning-fg)" }}>
                • {k}
              </div>
            ))}
            {summary.pendingFacts.slice(0, 8).map((k) => (
              <div key={k} className="truncate" style={{ color: "var(--text-secondary)" }}>
                • {k}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Open Questions & Requested Actions */}
      {(activeQuestions.length > 0 || activeActions.length > 0) && (
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            Action Items ({activeQuestions.length + activeActions.length})
          </div>
          <div className="space-y-1.5 text-xs">
            {activeActions.map((act) => (
              <div
                key={act.id}
                className="rounded-md border px-2.5 py-2"
                style={{ background: "var(--bg-canvas)" }}
              >
                <div className="font-medium">{act.title}</div>
                {act.detail && (
                  <div className="mt-0.5 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                    {act.detail}
                  </div>
                )}
              </div>
            ))}
            {activeQuestions.map((oq) => (
              <div
                key={oq.id}
                className="rounded-md border px-2.5 py-2"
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
