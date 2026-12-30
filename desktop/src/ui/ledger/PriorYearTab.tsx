import type { EngineEvaluationSummary } from "../../engine/engineClient";
import type { LedgerScreenActions, LedgerScreenState } from "../../viewModels/ledgerScreen";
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
  taxYear: number;
  priorYear: PriorYear;
  onConfirm: (field: string) => void;
}) {
  const { taxYear, priorYear, onConfirm } = props;
  return (
    <div>
      <h4
        className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Personal Carryforward Diff ({priorYear.returnYear} → {taxYear})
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
              <button onClick={() => onConfirm(cand.field)} className="desktop-btn">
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

export function PriorYearTab({
  state,
  actions,
}: {
  state: LedgerScreenState;
  actions: LedgerScreenActions;
}) {
  const { taxYear, priorYear } = state;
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
        <button onClick={actions.openDocuments} className="desktop-btn desktop-btn-primary">
          {priorYear ? "Open Documents" : "Add it in Documents"}
        </button>
      </div>

      {priorYear ? (
        <>
          <DerivedFacts taxYear={taxYear} priorYear={priorYear} />

          {priorYear.carryforwardCandidates.length > 0 && (
            <CarryforwardDiff
              taxYear={taxYear}
              priorYear={priorYear}
              onConfirm={actions.confirmUnchanged}
            />
          )}

          {priorYear.incomeBreakdown.length > 0 && <IncomeBreakdown priorYear={priorYear} />}

          {priorYear.warnings.length > 0 && <CrossCheckWarnings warnings={priorYear.warnings} />}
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
