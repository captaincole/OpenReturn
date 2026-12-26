import { confirmUnchanged } from "../../core/cadeActions";
import type { FilingRecord } from "../../core/filingStore";
import type { EngineEvaluationSummary } from "../../engine/engineClient";
import { formatMoney, formatValuePreview } from "../format";

type PriorYear = EngineEvaluationSummary["priorYear"];

function DerivedFacts({ taxYear, priorYear }: { taxYear: number; priorYear: PriorYear }) {
  return (
    <div>
      <h4
        className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Auto-Derived {taxYear} Carryover Facts ({priorYear.derivedFacts.length})
      </h4>
      <div className="divide-y rounded-xl border text-[14px]">
        {priorYear.derivedFacts.length === 0 ? (
          <div className="p-4" style={{ color: "var(--text-tertiary)" }}>
            No derived carryover facts active yet.
          </div>
        ) : (
          priorYear.derivedFacts.map((df) => (
            <div key={df.key} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <div className="font-mono text-[13px] font-medium">{df.key}</div>
                <div className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                  {df.sourceNote}
                </div>
              </div>
              <div className="font-semibold tabular-nums">{formatValuePreview(df.value)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function CarryforwardDiff(props: {
  filing: FilingRecord;
  priorYear: PriorYear;
  onMutated: () => Promise<void>;
}) {
  const { filing, priorYear, onMutated } = props;
  return (
    <div>
      <h4
        className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Personal Carryforward Diff ({priorYear.returnYear} → {filing.taxYear})
      </h4>
      <div className="divide-y rounded-xl border text-[14px]">
        {priorYear.carryforwardCandidates.map((cand) => (
          <div key={cand.field} className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              <div className="font-medium">{cand.label}</div>
              <div className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                Prior: {cand.priorValue}
                {cand.currentValue ? ` · Current: ${cand.currentValue}` : ""}
              </div>
            </div>
            {cand.status === "unconfirmed" ? (
              <button
                onClick={() => {
                  void confirmUnchanged(filing, cand.field).then(onMutated);
                }}
                className="desktop-btn"
              >
                Confirm Unchanged
              </button>
            ) : (
              <span
                className="rounded-md px-2.5 py-1 text-[12px] font-medium"
                style={{
                  background:
                    cand.status === "matches_current" ? "var(--positive-bg)" : "var(--warning-bg)",
                  color:
                    cand.status === "matches_current" ? "var(--positive-fg)" : "var(--warning-fg)",
                }}
              >
                {cand.status === "matches_current" ? "Matches" : "Changed in 2025"}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function IncomeBreakdown({ priorYear }: { priorYear: PriorYear }) {
  return (
    <div>
      <h4
        className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Prior-Year Income &amp; Schedule 1 Breakdown
      </h4>
      <div className="divide-y rounded-xl border text-[14px]">
        {priorYear.incomeBreakdown.map((row) => (
          <div key={`${row.line}-${row.label}`} className="flex justify-between px-4 py-3">
            <span>
              <span className="font-mono text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
                {row.line}
              </span>{" "}
              {row.label}
            </span>
            <span className="font-semibold tabular-nums">{formatMoney(row.amount)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CrossCheckWarnings({ warnings }: { warnings: PriorYear["warnings"] }) {
  return (
    <div
      className="rounded-xl border p-4 text-[14px]"
      style={{ background: "var(--warning-bg)", color: "var(--warning-fg)" }}
    >
      <div className="font-semibold">Cross-Check Warnings</div>
      <ul className="mt-1.5 list-disc pl-5">
        {warnings.map((warning, i) => (
          <li key={i}>{warning}</li>
        ))}
      </ul>
    </div>
  );
}

export function PriorYearTab(props: {
  filing: FilingRecord;
  summary: EngineEvaluationSummary | null;
  onOpenDocuments: () => void;
  onMutated: () => Promise<void>;
}) {
  const { filing, summary, onOpenDocuments, onMutated } = props;
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3
            className="text-[13px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Consolidated Prior-Year Workpaper
          </h3>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Derived deterministically by <code className="font-mono">@openreturn/engine</code> from
            ingested prior-year facts.
          </p>
        </div>
        <button onClick={onOpenDocuments} className="desktop-btn desktop-btn-primary">
          {summary?.priorYear.hasPriorYearReturn ? "Open Documents" : "Add it in Documents"}
        </button>
      </div>

      {summary?.priorYear.hasPriorYearReturn ? (
        <>
          <DerivedFacts taxYear={filing.taxYear} priorYear={summary.priorYear} />

          {summary.priorYear.carryforwardCandidates.length > 0 && (
            <CarryforwardDiff filing={filing} priorYear={summary.priorYear} onMutated={onMutated} />
          )}

          {summary.priorYear.incomeBreakdown.length > 0 && (
            <IncomeBreakdown priorYear={summary.priorYear} />
          )}

          {summary.priorYear.warnings.length > 0 && (
            <CrossCheckWarnings warnings={summary.priorYear.warnings} />
          )}
        </>
      ) : (
        <div
          className="rounded-xl border p-8 text-center text-[14.5px]"
          style={{ color: "var(--text-tertiary)" }}
        >
          This return has nothing from last year yet. Add last year&apos;s filed return to
          Documents, and let this return take it.
        </div>
      )}
    </div>
  );
}
