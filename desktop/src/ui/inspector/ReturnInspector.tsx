import type { OpenQuestionRecord } from "../../core/filingStore";
import type { PlanItem } from "../../core/memory";
import type { EngineEvaluationSummary } from "../../engine/engineClient";
import { formatMoney } from "../format";

function LiveTaxPicture({ summary }: { summary: EngineEvaluationSummary | null }) {
  const money = summary?.money;
  return (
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
              color: money?.caOwed && money.caOwed > 0 ? "var(--warning-fg)" : "var(--positive-fg)",
            }}
          >
            {formatMoney(money?.caOwed && money.caOwed > 0 ? money.caOwed : money?.caRefund)}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Rolling Plan */
function CadePlan({ plan }: { plan: PlanItem[] }) {
  return (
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
  );
}

/** Pending Engine Inputs */
function StillNeeded({ summary }: { summary: EngineEvaluationSummary }) {
  return (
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
  );
}

/** Why an unfinished return has no result */
function WhyNoResult({ notHandled }: Pick<EngineEvaluationSummary, "notHandled">) {
  return (
    <div>
      <div
        className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Why There Is No Result ({notHandled.length})
      </div>
      <div className="space-y-2 text-[13.5px]">
        {notHandled.map((gap) => (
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
  );
}

/** Open questions. The upload cards are in the conversation that asked (UploadCards). */
function ActiveQuestions({ activeQuestions }: { activeQuestions: OpenQuestionRecord[] }) {
  return (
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
  );
}

/** Default Inspector (Cade Chat / Deductions): Live Tax Picture + Plan + Pending */
export function ReturnInspector(props: {
  summary: EngineEvaluationSummary | null;
  plan: PlanItem[];
  openQuestions: OpenQuestionRecord[];
}) {
  const { summary, plan, openQuestions } = props;
  const activeQuestions = openQuestions.filter((question) => question.status === "open");
  return (
    <>
      <LiveTaxPicture summary={summary} />

      <CadePlan plan={plan} />

      {summary && (summary.pendingFacts.length > 0 || summary.pendingDecisions.length > 0) && (
        <StillNeeded summary={summary} />
      )}

      {summary && summary.notHandled.length > 0 && <WhyNoResult notHandled={summary.notHandled} />}

      {activeQuestions.length > 0 && <ActiveQuestions activeQuestions={activeQuestions} />}
    </>
  );
}
