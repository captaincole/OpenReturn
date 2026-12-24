import type { FilingRecord, OpenQuestionRecord, PriorYearRunRecord } from "../core/filingStore";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { NavSection } from "./App";
import { formatMoney, returnStatus, UNFINISHED_NOTE } from "./format";

export function OverviewView(props: {
  filing: FilingRecord | null;
  summary: EngineEvaluationSummary | null;
  openQuestions: OpenQuestionRecord[];
  /** Readings on the document shelf for this tax year that this return has not taken. */
  documentsToUse: number;
  priorYearRuns: PriorYearRunRecord[];
  priorYearBusyStage: string | null;
  onUploadPriorYearPdf: (file: File) => void;
  onAttachRequiredDoc: (attachmentKey: string, file: File) => void;
  onNavigate: (section: NavSection) => void;
  onSelectForm: (formId: string) => void;
}) {
  const {
    filing,
    summary,
    openQuestions,
    priorYearRuns,
    priorYearBusyStage,
    onUploadPriorYearPdf,
    onAttachRequiredDoc,
    onNavigate,
    onSelectForm,
  } = props;

  if (!filing) {
    return (
      <div
        className="flex h-full items-center justify-center p-12 text-[15px]"
        style={{ color: "var(--text-secondary)" }}
      >
        No return is open. Start one from Home.
      </div>
    );
  }

  const money = summary?.money;
  const requiredForms = (summary?.forms ?? []).filter((form) => form.required);
  const unresolvedQuestions = openQuestions.filter((question) => question.status === "open");
  const stillNeeded = summary ? summary.pendingFactCount + summary.pendingDecisionCount : 0;
  const unfinished = returnStatus(summary) === "Unfinished";
  const fedDed = summary?.deductions.comparison.federal;
  const caDed = summary?.deductions.comparison.ca;

  const fedHeadline =
    money?.federalOwed && money.federalOwed > 0
      ? { label: "Federal Owed", amount: money.federalOwed, tone: "var(--warning-fg)" }
      : {
          label: "Federal Refund",
          amount: money?.federalRefund ?? null,
          tone: "var(--positive-fg)",
        };

  const caHeadline =
    money?.caOwed && money.caOwed > 0
      ? { label: "California Owed", amount: money.caOwed, tone: "var(--warning-fg)" }
      : { label: "California Refund", amount: money?.caRefund ?? null, tone: "var(--positive-fg)" };

  return (
    <div className="h-full overflow-y-auto">
      {/* Top financial strip — bold Spotify/Claude-scale KPIs */}
      <div className="grid grid-cols-4 border-b" style={{ background: "var(--bg-inspector)" }}>
        <div className="border-r px-6 py-5">
          <div className="text-[13px] font-medium" style={{ color: "var(--text-tertiary)" }}>
            Wages
          </div>
          <div className="mt-1.5 text-[28px] leading-tight font-bold tracking-tight tabular-nums">
            {formatMoney(money?.wages)}
          </div>
          <div className="mt-1 text-[13px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
            AGI {formatMoney(money?.agi)}
          </div>
        </div>

        <div className="border-r px-6 py-5">
          <div className="text-[13px] font-medium" style={{ color: "var(--text-tertiary)" }}>
            {fedHeadline.label}
          </div>
          <div
            className="mt-1.5 text-[28px] leading-tight font-bold tracking-tight tabular-nums"
            style={{ color: fedHeadline.amount != null ? fedHeadline.tone : "var(--text-primary)" }}
          >
            {formatMoney(fedHeadline.amount)}
          </div>
          <div className="mt-1 text-[13px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
            Tax {formatMoney(money?.federalTax)} · Withheld {formatMoney(money?.federalWithheld)}
          </div>
        </div>

        <div className="border-r px-6 py-5">
          <div className="text-[13px] font-medium" style={{ color: "var(--text-tertiary)" }}>
            {caHeadline.label}
          </div>
          <div
            className="mt-1.5 text-[28px] leading-tight font-bold tracking-tight tabular-nums"
            style={{ color: caHeadline.amount != null ? caHeadline.tone : "var(--text-primary)" }}
          >
            {formatMoney(caHeadline.amount)}
          </div>
          <div className="mt-1 text-[13px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
            Tax {formatMoney(money?.caTax)} · Withheld {formatMoney(money?.caWithheld)}
          </div>
        </div>

        <div className="px-6 py-5">
          <div className="text-[13px] font-medium" style={{ color: "var(--text-tertiary)" }}>
            Filing Readiness
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{
                background: summary?.readyToFile ? "var(--positive-fg)" : "var(--warning-fg)",
              }}
            />
            <span className="text-[17px] font-semibold">{returnStatus(summary)}</span>
          </div>
          <div className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            {!summary
              ? "Calculating…"
              : unfinished
                ? "No result yet"
                : stillNeeded === 0
                  ? "Every answer is in."
                  : `${stillNeeded} answers still needed`}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[900px] p-6">
        <div>
          {props.documentsToUse > 0 && (
            <div
              className="mb-4 flex items-center justify-between gap-4 rounded-xl border p-4"
              style={{ background: "var(--bg-active)" }}
            >
              <div className="text-[14.5px]">
                Your documents hold {props.documentsToUse}{" "}
                {props.documentsToUse === 1 ? "reading" : "readings"} for this tax year that this
                return has not used.
              </div>
              <button
                onClick={() => onNavigate("documents")}
                className="desktop-btn desktop-btn-primary shrink-0"
              >
                Review and add them
              </button>
            </div>
          )}
          {/* The one next step */}
          <div
            className="mb-7 flex items-center justify-between gap-4 rounded-xl border p-4"
            style={{ background: "var(--bg-panel)" }}
          >
            <div>
              <div className="text-[15px] font-semibold">
                {summary?.readyToFile
                  ? "This return is ready for review."
                  : unfinished
                    ? UNFINISHED_NOTE
                    : stillNeeded > 0
                      ? `Cade still needs ${stillNeeded} answers for this return.`
                      : "Cade is ready to continue this return."}
              </div>
              <div className="mt-0.5 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                {unresolvedQuestions.length > 0
                  ? `${unresolvedQuestions.length} open ${unresolvedQuestions.length === 1 ? "question waits" : "questions wait"} for you. `
                  : ""}
                {unfinished
                  ? "Continue with Cade to see what is missing."
                  : "Cade asks one thing at a time; you can also add a document."}
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button onClick={() => onNavigate("ledger")} className="desktop-btn">
                See what is recorded
              </button>
              <button
                onClick={() => onNavigate("chat")}
                className="desktop-btn desktop-btn-primary"
              >
                Continue with Cade
              </button>
            </div>
          </div>

          <div className="mb-3.5 flex items-center justify-between">
            <h2
              className="text-[12.5px] font-semibold tracking-wider uppercase"
              style={{ color: "var(--text-tertiary)" }}
            >
              Forms on this return ({requiredForms.length})
            </h2>
            <button onClick={() => onNavigate("forms")} className="desktop-btn">
              Open forms
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <table className="w-full text-left text-[14px]">
              <thead>
                <tr
                  className="border-b"
                  style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
                >
                  <th className="px-4 py-2.5 font-medium">Form</th>
                  <th className="px-4 py-2.5 font-medium">Jurisdiction</th>
                  <th className="px-4 py-2.5 text-right font-medium">Lines filled</th>
                  <th className="px-4 py-2.5 text-right font-medium" />
                </tr>
              </thead>
              <tbody>
                {requiredForms.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-7 text-center text-[14px]"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      No forms yet. Talk to Cade or add a W-2 to begin.
                    </td>
                  </tr>
                ) : (
                  requiredForms.map((form) => (
                    <tr
                      key={form.formId}
                      className="border-b last:border-b-0 hover:bg-[var(--bg-hover)]"
                    >
                      <td className="px-4 py-3 font-medium">{form.title}</td>
                      <td
                        className="px-4 py-3 text-[13px] uppercase"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {form.jurisdiction}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {form.populatedFieldCount}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => {
                            onSelectForm(form.formId);
                            onNavigate("forms");
                          }}
                          className="font-medium hover:underline"
                          style={{ color: "var(--accent-fg)" }}
                        >
                          Open →
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Deductions comparison strip */}
          <div className="mt-7">
            <div className="mb-3.5 flex items-center justify-between">
              <h2
                className="text-[12.5px] font-semibold tracking-wider uppercase"
                style={{ color: "var(--text-tertiary)" }}
              >
                Deductions: standard or itemized
              </h2>
              <button onClick={() => onNavigate("deductions")} className="desktop-btn">
                Open deductions
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Federal", data: fedDed },
                { label: "California", data: caDed },
              ].map(({ label, data }) => (
                <div
                  key={label}
                  className="rounded-xl border p-4"
                  style={{ background: "var(--bg-panel)" }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-semibold">{label}</span>
                    <span
                      className="rounded-md px-2 py-0.5 text-[11.5px] font-semibold uppercase"
                      style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
                    >
                      {data?.recommendation ?? "not decided"}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5 text-[14px]">
                    <div className="flex justify-between">
                      <span style={{ color: "var(--text-secondary)" }}>Standard Deduction</span>
                      <span className="font-semibold tabular-nums">
                        {formatMoney(data?.standard)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span style={{ color: "var(--text-secondary)" }}>Itemized Total</span>
                      <span className="font-semibold tabular-nums">
                        {formatMoney(data?.itemized)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Prior-Year Return & Carryovers */}
          <div className="mt-7">
            <div className="mb-3.5 flex items-center justify-between">
              <h2
                className="text-[12.5px] font-semibold tracking-wider uppercase"
                style={{ color: "var(--text-tertiary)" }}
              >
                Last year&apos;s return ({(filing.taxYear ?? 2025) - 1})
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
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onUploadPriorYearPdf(file);
                    event.target.value = "";
                  }}
                />
              </label>
            </div>

            {priorYearBusyStage && (
              <div
                className="mb-3 rounded-lg border px-4 py-2.5 text-[14px]"
                style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
              >
                {priorYearBusyStage}
              </div>
            )}

            {summary?.priorYear.hasPriorYearReturn ? (
              <div className="rounded-xl border p-4" style={{ background: "var(--bg-panel)" }}>
                <div className="grid grid-cols-3 gap-4 border-b pb-3.5 text-[14px]">
                  <div>
                    <div className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
                      Prior Federal AGI
                    </div>
                    <div className="mt-0.5 text-[17px] font-semibold tabular-nums">
                      {formatMoney(summary.priorYear.headline.federalAgi)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
                      Prior Federal Tax
                    </div>
                    <div className="mt-0.5 text-[17px] font-semibold tabular-nums">
                      {formatMoney(summary.priorYear.headline.federalTotalTax)}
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
                      {summary.priorYear.derivedFacts.length} active
                    </div>
                  </div>
                </div>

                {summary.priorYear.incomeBreakdown.length > 0 && (
                  <div className="mt-3.5 space-y-1.5">
                    <div
                      className="text-[12px] font-semibold uppercase"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      Prior-Year Income &amp; Schedule 1 Breakdown
                    </div>
                    {summary.priorYear.incomeBreakdown.slice(0, 6).map((row) => (
                      <div
                        key={`${row.line}-${row.label}`}
                        className="flex justify-between text-[14px]"
                      >
                        <span style={{ color: "var(--text-secondary)" }}>
                          <span
                            className="font-mono text-[12.5px]"
                            style={{ color: "var(--text-tertiary)" }}
                          >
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
                      summary.priorYear.carryforwardCandidates.filter(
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
            ) : (
              <div
                className="rounded-xl border p-4 text-[14px] leading-relaxed"
                style={{ background: "var(--bg-panel)", color: "var(--text-secondary)" }}
              >
                Upload last year&apos;s Federal or California return PDF to automatically derive
                2025 carryovers (capital losses, Form 2210/FTB 5805 prior-year tax, overpayment
                applied) and pre-fill your Schedule 1 &amp; intake checklist.
                {priorYearRuns[0]?.error && (
                  <div className="mt-2 text-[13px]" style={{ color: "var(--danger-fg)" }}>
                    Last ingest error: {priorYearRuns[0].error}
                  </div>
                )}
              </div>
            )}
          </div>

          {summary && summary.attachments.length > 0 && (
            <div className="mt-7">
              <h2
                className="mb-3 text-[12.5px] font-semibold tracking-wider uppercase"
                style={{ color: "var(--text-tertiary)" }}
              >
                Required Attachments ({summary.attachments.length})
              </h2>
              <div className="divide-y rounded-xl border">
                {summary.attachments.map((att) => (
                  <div
                    key={att.key}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]"
                  >
                    <div className="min-w-0">
                      <div className="font-medium">{att.title}</div>
                      <div className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
                        {att.formId}
                        {att.about ? ` · ${att.about}` : ""}
                      </div>
                    </div>
                    {att.documentId ? (
                      <span
                        className="rounded-md px-2.5 py-1 text-[12px] font-medium"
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
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) onAttachRequiredDoc(att.key, file);
                            event.target.value = "";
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
      </div>
    </div>
  );
}
