import type { FilingRecord } from "../../core/filingStore";
import type { EngineEvaluationSummary } from "../../engine/engineClient";
import type { NavSection } from "../../viewModels/sections";
import { formatMoney } from "../format";

function PriorYearCard(props: {
  priorYear: EngineEvaluationSummary["priorYear"];
  onNavigate: (section: NavSection) => void;
}) {
  const { priorYear, onNavigate } = props;
  return (
    <div className="rounded-xl border p-4" style={{ background: "var(--bg-panel)" }}>
      <div className="grid grid-cols-3 gap-4 border-b pb-3.5 text-[14px]">
        <div>
          <div className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
            Prior Federal AGI
          </div>
          <div className="mt-0.5 text-[17px] font-semibold tabular-nums">
            {formatMoney(priorYear.headline.federalAgi)}
          </div>
        </div>
        <div>
          <div className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
            Prior Federal Tax
          </div>
          <div className="mt-0.5 text-[17px] font-semibold tabular-nums">
            {formatMoney(priorYear.headline.federalTotalTax)}
          </div>
        </div>
        <div>
          <div className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
            Derived 2025 Carryovers
          </div>
          <div
            className="mt-0.5 text-[17px] font-semibold tabular-nums"
            style={{ color: "var(--accent-fg)" }}
          >
            {priorYear.derivedFacts.length} active
          </div>
        </div>
      </div>

      {priorYear.incomeBreakdown.length > 0 && (
        <div className="mt-3.5 space-y-1.5">
          <div
            className="text-[12px] font-semibold uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Prior-Year Income &amp; Schedule 1 Breakdown
          </div>
          {priorYear.incomeBreakdown.slice(0, 6).map((row) => (
            <div key={`${row.line}-${row.label}`} className="flex justify-between text-[14px]">
              <span style={{ color: "var(--text-secondary)" }}>
                <span className="font-mono text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
                  [{row.line}]
                </span>{" "}
                {row.label}
              </span>
              <span className="font-medium tabular-nums">{formatMoney(row.amount)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3.5 flex items-center justify-between border-t pt-3 text-[13px]">
        <span style={{ color: "var(--text-tertiary)" }}>
          {
            priorYear.carryforwardCandidates.filter(
              (candidate) => candidate.status === "unconfirmed",
            ).length
          }{" "}
          unconfirmed personal carryforwards
        </span>
        <button
          onClick={() => onNavigate("ledger")}
          className="font-medium hover:underline"
          style={{ color: "var(--accent-fg)" }}
        >
          Open Prior-Year Workpaper →
        </button>
      </div>
    </div>
  );
}

/** Prior-Year Return & Carryovers */
export function LastYearReturn(props: {
  filing: FilingRecord;
  summary: EngineEvaluationSummary | null;
  onNavigate: (section: NavSection) => void;
}) {
  const { filing, summary, onNavigate } = props;
  return (
    <div className="mt-7">
      <div className="mb-3.5 flex items-center justify-between">
        <h2
          className="text-[12.5px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          Last year&apos;s return ({(filing.taxYear ?? 2025) - 1})
        </h2>
        <button onClick={() => onNavigate("documents")} className="desktop-btn">
          {summary?.priorYear.hasPriorYearReturn ? "Open Documents" : "Add it in Documents"}
        </button>
      </div>

      {summary?.priorYear.hasPriorYearReturn ? (
        <PriorYearCard priorYear={summary.priorYear} onNavigate={onNavigate} />
      ) : (
        <div
          className="rounded-xl border p-4 text-[14px] leading-relaxed"
          style={{ background: "var(--bg-panel)", color: "var(--text-secondary)" }}
        >
          Add last year&apos;s federal and California return to Documents, as a PDF. This return
          then takes what carries over from it: capital losses, last year&apos;s tax for the
          underpayment penalty, an overpayment applied to this year.
        </div>
      )}
    </div>
  );
}
