import { useState } from "react";
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import { draftNote } from "../core/draftStatus";
import type {
  FilingRecord,
  FilingStore,
  OpenQuestionRecord,
  PriorYearRunRecord,
  RequestedActionRecord,
  StoredDecisionRow,
  UserDocumentRecord,
} from "../core/filingStore";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import { formatBytes, formatMoney, formatValuePreview, verdictMeta } from "./format";
import { IconPlus } from "./Icons";

type LedgerTab = "facts" | "decisions" | "priorYear" | "questions" | "documents";

function DraftNote({ note }: { note: string | null }) {
  if (!note) return null;
  return (
    <div className="mt-0.5 text-[12.5px] font-normal" style={{ color: "var(--warning-fg)" }}>
      {note}
    </div>
  );
}

export function LedgerView(props: {
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord | null;
  summary: EngineEvaluationSummary | null;
  facts: TaxFactRow[];
  decisions: StoredDecisionRow[];
  openQuestions: OpenQuestionRecord[];
  requestedActions: RequestedActionRecord[];
  documents: UserDocumentRecord[];
  /** The last change of an answer: a PDF filled before it is out of date. */
  inputsChangedAt: string | null;
  priorYearRuns: PriorYearRunRecord[];
  priorYearBusyStage: string | null;
  onUploadPriorYearPdf: (file: File) => void;
  onAttachRequiredDoc: (attachmentKey: string, file: File) => void;
  selectedDecisionId: string | null;
  onSelectDecision: (id: string | null) => void;
  onMutated: () => Promise<void>;
}) {
  const {
    kernel,
    store,
    filing,
    summary,
    facts,
    decisions,
    openQuestions,
    requestedActions,
    documents,
    inputsChangedAt,
    priorYearRuns,
    priorYearBusyStage,
    onUploadPriorYearPdf,
    onAttachRequiredDoc,
    selectedDecisionId,
    onSelectDecision,
    onMutated,
  } = props;

  const [tab, setTab] = useState<LedgerTab>("facts");
  const [filter, setFilter] = useState("");
  const [addingFact, setAddingFact] = useState(false);
  const [newCategory, setNewCategory] = useState("identity");
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newSource, setNewSource] = useState("");

  if (!filing) {
    return (
      <div
        className="flex h-full items-center justify-center text-[15px]"
        style={{ color: "var(--text-tertiary)" }}
      >
        Create or select a filing to inspect its ledger.
      </div>
    );
  }

  async function handleAddFact(event: React.FormEvent) {
    event.preventDefault();
    if (!filing || !newKey.trim() || !newSource.trim()) return;
    let parsedValue: unknown = newValue.trim();
    if (parsedValue === "true") parsedValue = true;
    else if (parsedValue === "false") parsedValue = false;
    else if (/^-?\d+(\.\d+)?$/.test(String(parsedValue))) parsedValue = Number(parsedValue);

    await store.recordFact(filing.id, filing.taxYear, {
      category: newCategory.trim() || "other",
      key: newKey.trim(),
      value: parsedValue,
      sourceNote: newSource.trim(),
    });
    setNewKey("");
    setNewValue("");
    setNewSource("");
    setAddingFact(false);
    await onMutated();
  }

  async function handleExportDoc(doc: UserDocumentRecord) {
    if (!kernel.blobs.saveExportPdf) return;
    const bytes = await kernel.blobs.readBlob(doc.storagePath);
    await kernel.blobs.saveExportPdf(doc.filename, bytes);
  }

  const needle = filter.trim().toLowerCase();

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
        style={{ background: "var(--bg-toolbar)" }}
      >
        <div
          className="inline-flex rounded-lg border p-1 text-[13px]"
          style={{ background: "var(--bg-subtle)" }}
        >
          {(
            [
              ["facts", `Tax Facts (${facts.length})`],
              ["decisions", `AI Decisions (${decisions.length})`],
              [
                "priorYear",
                `Prior Year${summary?.priorYear.hasPriorYearReturn ? ` (${summary.priorYear.derivedFacts.length})` : ""}`,
              ],
              [
                "questions",
                `Questions & Actions (${
                  openQuestions.filter((i) => i.status === "open").length +
                  requestedActions.filter((i) => i.status === "open").length
                })`,
              ],
              ["documents", `Documents (${documents.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className="rounded-md px-3 py-1.5 font-medium"
              style={{
                background: tab === id ? "var(--bg-canvas)" : "transparent",
                color: tab === id ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter…"
            className="desktop-input w-56"
          />
          {tab === "facts" && (
            <button
              onClick={() => setAddingFact((previous) => !previous)}
              className="desktop-btn desktop-btn-primary"
            >
              <IconPlus className="h-4 w-4" />
              <span>Add Fact</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Add Fact bar */}
      {addingFact && tab === "facts" && (
        <form
          onSubmit={(event) => void handleAddFact(event)}
          className="grid grid-cols-12 gap-2.5 border-b px-5 py-3.5"
          style={{ background: "var(--bg-inspector)" }}
        >
          <input
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            placeholder="category"
            className="desktop-input col-span-2"
          />
          <input
            value={newKey}
            onChange={(event) => setNewKey(event.target.value)}
            placeholder="fact_key (e.g. identity.occupation)"
            className="desktop-input col-span-3 font-mono"
            required
          />
          <input
            value={newValue}
            onChange={(event) => setNewValue(event.target.value)}
            placeholder="value"
            className="desktop-input col-span-2"
            required
          />
          <input
            value={newSource}
            onChange={(event) => setNewSource(event.target.value)}
            placeholder="source citation (required)"
            className="desktop-input col-span-3"
            required
          />
          <button type="submit" className="desktop-btn desktop-btn-primary col-span-2">
            Save Fact
          </button>
        </form>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {tab === "facts" && (
          <table className="w-full text-left text-[14px]">
            <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
              <tr style={{ color: "var(--text-secondary)" }}>
                <th className="px-5 py-2.5 font-medium">Category</th>
                <th className="px-5 py-2.5 font-medium">Key</th>
                <th className="px-5 py-2.5 font-medium">Value</th>
                <th className="px-5 py-2.5 font-medium">Source Citation</th>
                <th className="px-5 py-2.5 text-right font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {facts
                .filter(
                  (fact) =>
                    !needle ||
                    fact.key.toLowerCase().includes(needle) ||
                    fact.category.toLowerCase().includes(needle) ||
                    (fact.sourceNote ?? "").toLowerCase().includes(needle),
                )
                .map((fact) => (
                  <tr key={fact.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-5 py-3" style={{ color: "var(--text-secondary)" }}>
                      {fact.category}
                    </td>
                    <td className="px-5 py-3 font-mono text-[13px] font-medium">{fact.key}</td>
                    <td className="max-w-xs truncate px-5 py-3 tabular-nums">
                      {formatValuePreview(fact.value)}
                    </td>
                    <td
                      className="max-w-sm truncate px-5 py-3 text-[13px]"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      {fact.sourceNote}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => void store.deleteFact(fact.id).then(onMutated)}
                        className="text-[13px] font-medium hover:underline"
                        style={{ color: "var(--danger-fg)" }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}

        {tab === "decisions" && (
          <table className="w-full text-left text-[14px]">
            <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
              <tr style={{ color: "var(--text-secondary)" }}>
                <th className="px-5 py-2.5 font-medium">Decision Key</th>
                <th className="px-5 py-2.5 font-medium">Decision</th>
                <th className="px-5 py-2.5 font-medium">Rationale</th>
                <th className="px-5 py-2.5 font-medium">Canon Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {decisions
                .filter(
                  (decision) =>
                    !needle ||
                    decision.decisionKey.toLowerCase().includes(needle) ||
                    decision.rationale.toLowerCase().includes(needle),
                )
                .map((dec) => {
                  const badge = verdictMeta(dec.verdict);
                  const selected = selectedDecisionId === dec.id;
                  return (
                    <tr
                      key={dec.id}
                      onClick={() => onSelectDecision(dec.id)}
                      className="cursor-pointer hover:bg-[var(--bg-hover)]"
                      style={{ background: selected ? "var(--bg-active)" : undefined }}
                    >
                      <td className="px-5 py-3 font-mono text-[13px] font-medium">
                        {dec.decisionKey}
                      </td>
                      <td className="px-5 py-3 font-medium">{formatValuePreview(dec.decision)}</td>
                      <td
                        className="max-w-md truncate px-5 py-3 text-[13.5px]"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {dec.rationale}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className="rounded-md px-2 py-0.5 text-[12px] font-medium"
                          style={{ background: badge.bg, color: badge.fg }}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}

        {tab === "priorYear" && (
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
                  Derived deterministically by <code className="font-mono">@openreturn/engine</code>{" "}
                  from ingested prior-year facts.
                </p>
              </div>
              <label className="desktop-btn desktop-btn-primary cursor-pointer">
                <span>{priorYearBusyStage ? "Ingesting…" : "Upload 2024 Return PDF"}</span>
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
                className="rounded-lg border px-4 py-2.5 text-[14px]"
                style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
              >
                {priorYearBusyStage}
              </div>
            )}

            {summary?.priorYear.hasPriorYearReturn ? (
              <>
                <div>
                  <h4
                    className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Auto-Derived {filing.taxYear} Carryover Facts (
                    {summary.priorYear.derivedFacts.length})
                  </h4>
                  <div className="divide-y rounded-xl border text-[14px]">
                    {summary.priorYear.derivedFacts.length === 0 ? (
                      <div className="p-4" style={{ color: "var(--text-tertiary)" }}>
                        No derived carryover facts active yet.
                      </div>
                    ) : (
                      summary.priorYear.derivedFacts.map((df) => (
                        <div
                          key={df.key}
                          className="flex items-center justify-between gap-4 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-[13px] font-medium">{df.key}</div>
                            <div className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                              {df.sourceNote}
                            </div>
                          </div>
                          <div className="font-semibold tabular-nums">
                            {formatValuePreview(df.value)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {summary.priorYear.carryforwardCandidates.length > 0 && (
                  <div>
                    <h4
                      className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      Personal Carryforward Diff ({summary.priorYear.returnYear} → {filing.taxYear})
                    </h4>
                    <div className="divide-y rounded-xl border text-[14px]">
                      {summary.priorYear.carryforwardCandidates.map((cand) => (
                        <div
                          key={cand.field}
                          className="flex items-center justify-between gap-4 px-4 py-3"
                        >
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
                                const allowed = [
                                  "filing_status",
                                  "address",
                                  "taxpayer_occupation",
                                  "spouse_occupation",
                                  "taxpayer_name",
                                  "spouse_name",
                                  "dependents",
                                ] as const;
                                const match = allowed.find((field) => field === cand.field);
                                if (match) {
                                  void store
                                    .confirmPriorYearCarryforward({
                                      filingId: filing.id,
                                      taxYear: filing.taxYear,
                                      fields: [match],
                                    })
                                    .then(onMutated);
                                }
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
                                  cand.status === "matches_current"
                                    ? "var(--positive-bg)"
                                    : "var(--warning-bg)",
                                color:
                                  cand.status === "matches_current"
                                    ? "var(--positive-fg)"
                                    : "var(--warning-fg)",
                              }}
                            >
                              {cand.status === "matches_current" ? "Matches" : "Changed in 2025"}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {summary.priorYear.incomeBreakdown.length > 0 && (
                  <div>
                    <h4
                      className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      Prior-Year Income &amp; Schedule 1 Breakdown
                    </h4>
                    <div className="divide-y rounded-xl border text-[14px]">
                      {summary.priorYear.incomeBreakdown.map((row) => (
                        <div
                          key={`${row.line}-${row.label}`}
                          className="flex justify-between px-4 py-3"
                        >
                          <span>
                            <span
                              className="font-mono text-[12.5px]"
                              style={{ color: "var(--text-tertiary)" }}
                            >
                              {row.line}
                            </span>{" "}
                            {row.label}
                          </span>
                          <span className="font-semibold tabular-nums">
                            {formatMoney(row.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {summary.priorYear.warnings.length > 0 && (
                  <div
                    className="rounded-xl border p-4 text-[14px]"
                    style={{ background: "var(--warning-bg)", color: "var(--warning-fg)" }}
                  >
                    <div className="font-semibold">Cross-Check Warnings</div>
                    <ul className="mt-1.5 list-disc pl-5">
                      {summary.priorYear.warnings.map((warning, i) => (
                        <li key={i}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div
                className="rounded-xl border p-8 text-center text-[14.5px]"
                style={{ color: "var(--text-tertiary)" }}
              >
                No prior-year return ingested yet. Upload your 2024 Form 1040 or CA Form 540 PDF
                above to populate carryovers, Schedule 1 breakdown, and personal carryforwards.
              </div>
            )}

            {priorYearRuns.length > 0 && (
              <div>
                <h4
                  className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Ingest History
                </h4>
                <div className="divide-y rounded-xl border text-[14px]">
                  {priorYearRuns.map((run) => (
                    <div key={run.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <div className="font-medium">{run.filename}</div>
                        <div className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                          {run.pageCount} pages ·{" "}
                          {run.formsDetected.join(", ") || run.error || run.stage}
                        </div>
                      </div>
                      <span className="font-mono text-[13px] capitalize">{run.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "questions" && (
          <div className="space-y-6 p-6">
            <div>
              <h3
                className="mb-2.5 text-[12.5px] font-semibold tracking-wider uppercase"
                style={{ color: "var(--text-tertiary)" }}
              >
                Open Questions
              </h3>
              <div className="divide-y rounded-xl border text-[14px]">
                {openQuestions.length === 0 ? (
                  <div className="p-5" style={{ color: "var(--text-tertiary)" }}>
                    No open questions.
                  </div>
                ) : (
                  openQuestions.map((oq) => (
                    <div key={oq.id} className="flex items-start justify-between gap-4 p-4">
                      <div>
                        <div className="font-medium">{oq.question}</div>
                        {oq.context && (
                          <div
                            className="mt-1 text-[13px]"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {oq.context}
                          </div>
                        )}
                      </div>
                      {oq.status === "open" ? (
                        <button
                          onClick={() => void store.resolveOpenQuestion(oq.id).then(onMutated)}
                          className="desktop-btn shrink-0"
                        >
                          Mark Resolved
                        </button>
                      ) : (
                        <span
                          className="text-[13px] font-medium"
                          style={{ color: "var(--positive-fg)" }}
                        >
                          Resolved
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h3
                className="mb-2.5 text-[12.5px] font-semibold tracking-wider uppercase"
                style={{ color: "var(--text-tertiary)" }}
              >
                Requested Documents &amp; Actions
              </h3>
              <div className="divide-y rounded-xl border text-[14px]">
                {requestedActions.length === 0 ? (
                  <div className="p-5" style={{ color: "var(--text-tertiary)" }}>
                    No requested actions.
                  </div>
                ) : (
                  requestedActions.map((act) => (
                    <div key={act.id} className="flex items-center justify-between gap-4 p-4">
                      <div>
                        <div className="font-medium">{act.title}</div>
                        {act.detail && (
                          <div className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                            {act.detail}
                          </div>
                        )}
                      </div>
                      {act.status === "open" ? (
                        <button
                          onClick={() =>
                            void store.setRequestedActionStatus(act.id, "dismissed").then(onMutated)
                          }
                          className="desktop-btn"
                        >
                          Dismiss
                        </button>
                      ) : (
                        <span
                          className="text-[13px] capitalize"
                          style={{ color: "var(--text-tertiary)" }}
                        >
                          {act.status}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "documents" && (
          <div className="space-y-4">
            {summary && summary.attachments.length > 0 && (
              <div className="border-b p-5">
                <h3
                  className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Required Return Attachments ({summary.attachments.length})
                </h3>
                <div className="divide-y rounded-xl border text-[14px]">
                  {summary.attachments.map((att) => (
                    <div
                      key={att.key}
                      className="flex items-center justify-between gap-4 px-4 py-3"
                    >
                      <div>
                        <div className="font-medium">{att.title}</div>
                        <div className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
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

            <table className="w-full text-left text-[14px]">
              <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
                <tr style={{ color: "var(--text-secondary)" }}>
                  <th className="px-5 py-2.5 font-medium">Filename</th>
                  <th className="px-5 py-2.5 font-medium">Category</th>
                  <th className="px-5 py-2.5 text-right font-medium">Size</th>
                  <th className="px-5 py-2.5 text-right font-medium">Export</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {documents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-10 text-center"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      No uploaded or generated documents yet. Attach a PDF in Cade Chat or fill a
                      form PDF in Forms &amp; PDFs.
                    </td>
                  </tr>
                ) : (
                  documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-5 py-3 font-medium">
                        {doc.filename}
                        <DraftNote note={draftNote(doc, summary?.forms ?? [], inputsChangedAt)} />
                      </td>
                      <td
                        className="px-5 py-3 capitalize"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {doc.category}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">
                        {formatBytes(doc.sizeBytes)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {kernel.blobs.saveExportPdf && (
                          <button
                            onClick={() => void handleExportDoc(doc)}
                            className="font-medium hover:underline"
                            style={{ color: "var(--accent-fg)" }}
                          >
                            Save As…
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
