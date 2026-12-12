import type {
  FilingRecord,
  OpenQuestionRecord,
  PriorYearRunRecord,
  StoredDecisionRow,
} from "../core/filingStore";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { NavSection } from "./App";
import { formatMoney, verdictMeta } from "./format";

export function OverviewView(props: {
  filing: FilingRecord | null;
  summary: EngineEvaluationSummary | null;
  factCount: number;
  decisions: StoredDecisionRow[];
  openQuestions: OpenQuestionRecord[];
  priorYearRuns: PriorYearRunRecord[];
  priorYearBusyStage: string | null;
  onUploadPriorYearPdf: (file: File) => void;
  onAttachRequiredDoc: (attachmentKey: string, file: File) => void;
  onNavigate: (section: NavSection) => void;
  onSelectForm: (formId: string) => void;
  onCreateSample: () => void;
  onCreateBlank: () => void;
}) {
  const {
    filing,
    summary,
    factCount,
    decisions,
    openQuestions,
    priorYearRuns,
    priorYearBusyStage,
    onUploadPriorYearPdf,
    onAttachRequiredDoc,
    onNavigate,
    onSelectForm,
    onCreateSample,
    onCreateBlank,
  } = props;

  if (!filing) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-10 text-center">
        <div className="max-w-md space-y-4">
          <h2 className="text-lg font-semibold">Welcome to OpenReturn</h2>
          <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Private, single-user desktop tax preparation. All facts, documents, and tax law stay
            locally on your machine, and form calculations run inside the isolated TypeScript tax
            engine.
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button onClick={onCreateBlank} className="desktop-btn desktop-btn-primary">
              Start 2025 Return
            </button>
            <button onClick={onCreateSample} className="desktop-btn">
              Load Sample Return (Alex 2025)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const money = summary?.money;
  const requiredForms = (summary?.forms ?? []).filter((f) => f.required);
  const unresolvedQuestions = openQuestions.filter((q) => q.status === "open");
  const fedDed = summary?.deductions.comparison.federal;
  const caDed = summary?.deductions.comparison.ca;

  const fedHeadline =
    money?.federalOwed && money.federalOwed > 0
      ? { label: "Federal Owed", amount: money.federalOwed, tone: "var(--warning-fg)" }
      : { label: "Federal Refund", amount: money?.federalRefund ?? null, tone: "var(--positive-fg)" };

  const caHeadline =
    money?.caOwed && money.caOwed > 0
      ? { label: "California Owed", amount: money.caOwed, tone: "var(--warning-fg)" }
      : { label: "California Refund", amount: money?.caRefund ?? null, tone: "var(--positive-fg)" };

  return (
    <div className="h-full overflow-y-auto">
      {/* Top financial strip — hairline desktop ledger columns */}
      <div
        className="grid grid-cols-4 border-b"
        style={{ background: "var(--bg-inspector)" }}
      >
        <div className="border-r px-5 py-4">
          <div className="text-[11px] font-medium" style={{ color: "var(--text-tertiary)" }}>
            W-2 Wages (1040 Line 1a)
          </div>
          <div className="tabular-nums mt-1 text-xl font-semibold">
            {formatMoney(money?.wages)}
          </div>
          <div className="tabular-nums mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
            AGI {formatMoney(money?.agi)}
          </div>
        </div>

        <div className="border-r px-5 py-4">
          <div className="text-[11px] font-medium" style={{ color: "var(--text-tertiary)" }}>
            {fedHeadline.label}
          </div>
          <div
            className="tabular-nums mt-1 text-xl font-semibold"
            style={{ color: fedHeadline.amount != null ? fedHeadline.tone : "var(--text-primary)" }}
          >
            {formatMoney(fedHeadline.amount)}
          </div>
          <div className="tabular-nums mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
            Tax {formatMoney(money?.federalTax)} · Withheld {formatMoney(money?.federalWithheld)}
          </div>
        </div>

        <div className="border-r px-5 py-4">
          <div className="text-[11px] font-medium" style={{ color: "var(--text-tertiary)" }}>
            {caHeadline.label}
          </div>
          <div
            className="tabular-nums mt-1 text-xl font-semibold"
            style={{ color: caHeadline.amount != null ? caHeadline.tone : "var(--text-primary)" }}
          >
            {formatMoney(caHeadline.amount)}
          </div>
          <div className="tabular-nums mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
            Tax {formatMoney(money?.caTax)} · Withheld {formatMoney(money?.caWithheld)}
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[11px] font-medium" style={{ color: "var(--text-tertiary)" }}>
            Filing Readiness
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{
                background: summary?.readyToFile ? "var(--positive-fg)" : "var(--warning-fg)",
              }}
            />
            <span className="text-sm font-semibold">
              {summary?.readyToFile ? "Ready for CPA Review" : "In Progress"}
            </span>
          </div>
          <div className="mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
            {summary
              ? `${summary.pendingFactCount} pending facts · ${summary.pendingDecisionCount} decisions`
              : "Evaluating…"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-0">
        {/* Left column: Required Forms + Deductions Comparison */}
        <div className="col-span-7 border-r p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
              Required Forms ({requiredForms.length})
            </h2>
            <button onClick={() => onNavigate("forms")} className="desktop-btn">
              Open Forms &amp; PDFs
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}>
                  <th className="px-3 py-2 font-medium">Form</th>
                  <th className="px-3 py-2 font-medium">Jurisdiction</th>
                  <th className="px-3 py-2 text-right font-medium">Populated Lines</th>
                  <th className="px-3 py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {requiredForms.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center" style={{ color: "var(--text-tertiary)" }}>
                      No forms required yet. Talk to Cade or upload a W-2 to begin.
                    </td>
                  </tr>
                ) : (
                  requiredForms.map((form) => (
                    <tr key={form.formId} className="border-b last:border-b-0 hover:bg-[var(--bg-hover)]">
                      <td className="px-3 py-2 font-medium">{form.title}</td>
                      <td className="px-3 py-2 uppercase" style={{ color: "var(--text-secondary)" }}>
                        {form.jurisdiction}
                      </td>
                      <td className="tabular-nums px-3 py-2 text-right">{form.populatedFieldCount}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          onClick={() => {
                            onSelectForm(form.formId);
                            onNavigate("forms");
                          }}
                          className="font-medium hover:underline"
                          style={{ color: "var(--accent-fg)" }}
                        >
                          Inspect &amp; PDF →
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Deductions comparison strip */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
                Deductions — Standard vs. Itemized
              </h2>
              <button onClick={() => onNavigate("deductions")} className="desktop-btn">
                Open Deductions
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Federal (Schedule A)", data: fedDed },
                { label: "California (Schedule CA)", data: caDed },
              ].map(({ label, data }) => (
                <div key={label} className="rounded-lg border p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{label}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                      style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
                    >
                      {data?.recommendation ?? "pending"}
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span style={{ color: "var(--text-secondary)" }}>Standard Deduction</span>
                      <span className="tabular-nums font-medium">{formatMoney(data?.standard)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: "var(--text-secondary)" }}>Itemized Total</span>
                      <span className="tabular-nums font-medium">{formatMoney(data?.itemized)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Prior-Year Return & Carryovers (PR #1116) */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
                Last Year&apos;s Return &amp; Carryovers ({(filing.taxYear ?? 2025) - 1})
              </h2>
              <label className="desktop-btn cursor-pointer">
                <span>
                  {priorYearBusyStage
                    ? "Ingesting…"
                    : summary?.priorYear.hasPriorYearReturn
                      ? "Upload Another PDF"
                      : "Upload 2024 Return PDF"}
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  disabled={priorYearBusyStage !== null}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadPriorYearPdf(file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {priorYearBusyStage && (
              <div
                className="mb-3 rounded-lg border px-3.5 py-2 text-xs"
                style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
              >
                {priorYearBusyStage}
              </div>
            )}

            {summary?.priorYear.hasPriorYearReturn ? (
              <div className="rounded-lg border p-4">
                <div className="grid grid-cols-3 gap-3 border-b pb-3 text-xs">
                  <div>
                    <div style={{ color: "var(--text-tertiary)" }}>Prior Federal AGI</div>
                    <div className="tabular-nums mt-0.5 text-sm font-semibold">
                      {formatMoney(summary.priorYear.headline.federalAgi)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "var(--text-tertiary)" }}>Prior Federal Tax</div>
                    <div className="tabular-nums mt-0.5 text-sm font-semibold">
                      {formatMoney(summary.priorYear.headline.federalTotalTax)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "var(--text-tertiary)" }}>Derived 2025 Carryovers</div>
                    <div className="tabular-nums mt-0.5 text-sm font-semibold" style={{ color: "var(--accent-fg)" }}>
                      {summary.priorYear.derivedFacts.length} active
                    </div>
                  </div>
                </div>

                {summary.priorYear.incomeBreakdown.length > 0 && (
                  <div className="mt-3 space-y-1">
                    <div className="text-[10.5px] font-semibold uppercase" style={{ color: "var(--text-tertiary)" }}>
                      Prior-Year Income &amp; Schedule 1 Breakdown
                    </div>
                    {summary.priorYear.incomeBreakdown.slice(0, 6).map((row) => (
                      <div key={`${row.line}-${row.label}`} className="flex justify-between text-xs">
                        <span style={{ color: "var(--text-secondary)" }}>
                          <span className="font-mono text-[10.5px]" style={{ color: "var(--text-tertiary)" }}>
                            [{row.line}]
                          </span>{" "}
                          {row.label}
                        </span>
                        <span className="tabular-nums font-medium">{formatMoney(row.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between border-t pt-2.5 text-[11px]">
                  <span style={{ color: "var(--text-tertiary)" }}>
                    {summary.priorYear.carryforwardCandidates.filter((c) => c.status === "unconfirmed").length}{" "}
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
            ) : (
              <div className="rounded-lg border p-3.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                Upload last year&apos;s Federal or California return PDF to automatically derive
                2025 carryovers (capital losses, Form 2210/FTB 5805 prior-year tax, overpayment
                applied) and pre-fill your Schedule 1 &amp; intake checklist.
                {priorYearRuns[0]?.error && (
                  <div className="mt-1.5 text-[11px]" style={{ color: "var(--danger-fg)" }}>
                    Last ingest error: {priorYearRuns[0].error}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Required Non-Form Attachments */}
          {summary && summary.attachments.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
                Required Attachments ({summary.attachments.length})
              </h2>
              <div className="divide-y rounded-lg border">
                {summary.attachments.map((att) => (
                  <div key={att.key} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium">{att.title}</div>
                      <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                        {att.formId}
                        {att.about ? ` · ${att.about}` : ""}
                      </div>
                    </div>
                    {att.documentId ? (
                      <span
                        className="rounded px-2 py-0.5 text-[10.5px] font-medium"
                        style={{ background: "var(--positive-bg)", color: "var(--positive-fg)" }}
                      >
                        Attached
                      </span>
                    ) : (
                      <label className="desktop-btn cursor-pointer">
                        <span>Attach PDF</span>
                        <input
                          type="file"
                          accept="application/pdf,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onAttachRequiredDoc(att.key, f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: Next Steps, Open Questions, Recent Decisions */}
        <div className="col-span-5 space-y-5 p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
                Filing Ledger Summary
              </h2>
              <button onClick={() => onNavigate("ledger")} className="desktop-btn">
                Open Ledger
              </button>
            </div>
            <div className="grid grid-cols-3 divide-x rounded-lg border text-center">
              <div className="py-2.5">
                <div className="tabular-nums text-base font-semibold">{factCount}</div>
                <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                  Cited Facts
                </div>
              </div>
              <div className="py-2.5">
                <div className="tabular-nums text-base font-semibold">{decisions.length}</div>
                <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                  AI Decisions
                </div>
              </div>
              <div className="py-2.5">
                <div className="tabular-nums text-base font-semibold">{unresolvedQuestions.length}</div>
                <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                  Open Questions
                </div>
              </div>
            </div>
          </div>

          {summary && (summary.pendingFacts.length > 0 || summary.pendingDecisions.length > 0) && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
                  Engine Pending Inputs
                </h2>
                <button onClick={() => onNavigate("chat")} className="desktop-btn desktop-btn-primary">
                  Continue with Cade
                </button>
              </div>
              <div className="space-y-1 rounded-lg border p-3 font-mono text-[11px]">
                {summary.pendingDecisions.slice(0, 6).map((key) => (
                  <div key={key} style={{ color: "var(--warning-fg)" }}>
                    [decision] {key}
                  </div>
                ))}
                {summary.pendingFacts.slice(0, 8).map((key) => (
                  <div key={key} style={{ color: "var(--text-secondary)" }}>
                    [fact] {key}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
              Recent Decisions &amp; Canon Reviews
            </h2>
            <div className="divide-y rounded-lg border">
              {decisions.slice(0, 6).map((dec) => {
                const badge = verdictMeta(dec.verdict);
                return (
                  <div key={dec.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate font-mono text-[11.5px] font-medium">
                        {dec.decisionKey}
                      </div>
                      <div className="truncate text-[11px]" style={{ color: "var(--text-secondary)" }}>
                        {dec.rationale}
                      </div>
                    </div>
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                      style={{ background: badge.bg, color: badge.fg }}
                    >
                      {badge.label}
                    </span>
                  </div>
                );
              })}
              {decisions.length === 0 && (
                <div className="px-3 py-4 text-center text-xs" style={{ color: "var(--text-tertiary)" }}>
                  No AI decisions recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
