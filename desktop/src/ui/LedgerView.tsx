import { useState } from "react";
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import type {
  FilingRecord,
  FilingStore,
  OpenQuestionRecord,
  RequestedActionRecord,
  StoredDecisionRow,
  UserDocumentRecord,
} from "../core/filingStore";
import type { DesktopKernel } from "../kernel/types";
import { formatBytes, formatValuePreview, verdictMeta } from "./format";
import { IconPlus } from "./Icons";

type LedgerTab = "facts" | "decisions" | "questions" | "documents";

export function LedgerView(props: {
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord | null;
  facts: TaxFactRow[];
  decisions: StoredDecisionRow[];
  openQuestions: OpenQuestionRecord[];
  requestedActions: RequestedActionRecord[];
  documents: UserDocumentRecord[];
  selectedDecisionId: string | null;
  onSelectDecision: (id: string | null) => void;
  onMutated: () => Promise<void>;
}) {
  const {
    kernel,
    store,
    filing,
    facts,
    decisions,
    openQuestions,
    requestedActions,
    documents,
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
      <div className="flex h-full items-center justify-center text-xs" style={{ color: "var(--text-tertiary)" }}>
        Create or select a filing to inspect its ledger.
      </div>
    );
  }

  async function handleAddFact(e: React.FormEvent) {
    e.preventDefault();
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

  const q = filter.trim().toLowerCase();

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Toolbar */}
      <div
        className="flex items-center justify-between gap-3 border-b px-4 py-2"
        style={{ background: "var(--bg-toolbar)" }}
      >
        <div
          className="inline-flex rounded-md border p-0.5 text-xs"
          style={{ background: "var(--bg-subtle)" }}
        >
          {(
            [
              ["facts", `Tax Facts (${facts.length})`],
              ["decisions", `AI Decisions (${decisions.length})`],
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
              className="rounded px-2.5 py-1 text-[11.5px] font-medium"
              style={{
                background: tab === id ? "var(--bg-canvas)" : "transparent",
                color: tab === id ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter…"
            className="desktop-input w-48"
          />
          {tab === "facts" && (
            <button
              onClick={() => setAddingFact((v) => !v)}
              className="desktop-btn desktop-btn-primary"
            >
              <IconPlus className="h-3.5 w-3.5" />
              <span>Add Fact</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Add Fact bar */}
      {addingFact && tab === "facts" && (
        <form
          onSubmit={(e) => void handleAddFact(e)}
          className="grid grid-cols-12 gap-2 border-b px-4 py-3"
          style={{ background: "var(--bg-inspector)" }}
        >
          <input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="category"
            className="desktop-input col-span-2"
          />
          <input
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="fact_key (e.g. identity.occupation)"
            className="desktop-input col-span-3 font-mono"
            required
          />
          <input
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="value"
            className="desktop-input col-span-2"
            required
          />
          <input
            value={newSource}
            onChange={(e) => setNewSource(e.target.value)}
            placeholder="source citation (required)"
            className="desktop-input col-span-3"
            required
          />
          <button type="submit" className="desktop-btn desktop-btn-primary col-span-2">
            Save Fact
          </button>
        </form>
      )}

      {/* Table body */}
      <div className="flex-1 overflow-y-auto">
        {tab === "facts" && (
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
              <tr style={{ color: "var(--text-secondary)" }}>
                <th className="px-4 py-2 font-medium">Category</th>
                <th className="px-4 py-2 font-medium">Key</th>
                <th className="px-4 py-2 font-medium">Value</th>
                <th className="px-4 py-2 font-medium">Source Citation</th>
                <th className="px-4 py-2 text-right font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {facts
                .filter(
                  (f) =>
                    !q ||
                    f.key.toLowerCase().includes(q) ||
                    f.category.toLowerCase().includes(q) ||
                    (f.sourceNote ?? "").toLowerCase().includes(q),
                )
                .map((fact) => (
                  <tr key={fact.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2" style={{ color: "var(--text-secondary)" }}>
                      {fact.category}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11px] font-medium">{fact.key}</td>
                    <td className="tabular-nums max-w-xs truncate px-4 py-2">
                      {formatValuePreview(fact.value)}
                    </td>
                    <td className="max-w-sm truncate px-4 py-2 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                      {fact.sourceNote}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        onClick={() => void store.deleteFact(fact.id).then(onMutated)}
                        className="text-[11px] hover:underline"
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
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
              <tr style={{ color: "var(--text-secondary)" }}>
                <th className="px-4 py-2 font-medium">Decision Key</th>
                <th className="px-4 py-2 font-medium">Decision</th>
                <th className="px-4 py-2 font-medium">Rationale</th>
                <th className="px-4 py-2 font-medium">Canon Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {decisions
                .filter(
                  (d) =>
                    !q ||
                    d.decisionKey.toLowerCase().includes(q) ||
                    d.rationale.toLowerCase().includes(q),
                )
                .map((dec) => {
                  const badge = verdictMeta(dec.verdict);
                  const selected = selectedDecisionId === dec.id;
                  return (
                    <tr
                      key={dec.id}
                      onClick={() => onSelectDecision(dec.id)}
                      className="cursor-pointer"
                      style={{ background: selected ? "var(--bg-active)" : undefined }}
                    >
                      <td className="px-4 py-2.5 font-mono text-[11px] font-medium">
                        {dec.decisionKey}
                      </td>
                      <td className="px-4 py-2.5 font-medium">{formatValuePreview(dec.decision)}</td>
                      <td className="max-w-md truncate px-4 py-2.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                        {dec.rationale}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className="rounded px-1.5 py-0.5 text-[10.5px] font-medium"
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

        {tab === "questions" && (
          <div className="space-y-5 p-5">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
                Open Questions
              </h3>
              <div className="divide-y rounded-lg border">
                {openQuestions.length === 0 ? (
                  <div className="p-4 text-xs" style={{ color: "var(--text-tertiary)" }}>
                    No open questions.
                  </div>
                ) : (
                  openQuestions.map((oq) => (
                    <div key={oq.id} className="flex items-start justify-between gap-3 p-3">
                      <div>
                        <div className="text-xs font-medium">{oq.question}</div>
                        {oq.context && (
                          <div className="mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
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
                        <span className="text-[11px]" style={{ color: "var(--positive-fg)" }}>
                          Resolved
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
                Requested Documents &amp; Actions
              </h3>
              <div className="divide-y rounded-lg border">
                {requestedActions.length === 0 ? (
                  <div className="p-4 text-xs" style={{ color: "var(--text-tertiary)" }}>
                    No requested actions.
                  </div>
                ) : (
                  requestedActions.map((act) => (
                    <div key={act.id} className="flex items-center justify-between gap-3 p-3">
                      <div>
                        <div className="text-xs font-medium">{act.title}</div>
                        {act.detail && (
                          <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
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
                        <span className="text-[11px] capitalize" style={{ color: "var(--text-tertiary)" }}>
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
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
              <tr style={{ color: "var(--text-secondary)" }}>
                <th className="px-4 py-2 font-medium">Filename</th>
                <th className="px-4 py-2 font-medium">Category</th>
                <th className="px-4 py-2 text-right font-medium">Size</th>
                <th className="px-4 py-2 text-right font-medium">Export</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center" style={{ color: "var(--text-tertiary)" }}>
                    No uploaded or generated documents yet. Attach a PDF in Cade Chat or fill a
                    form PDF in Forms &amp; PDFs.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2 font-medium">{doc.filename}</td>
                    <td className="px-4 py-2 capitalize" style={{ color: "var(--text-secondary)" }}>
                      {doc.category}
                    </td>
                    <td className="tabular-nums px-4 py-2 text-right">
                      {formatBytes(doc.sizeBytes)}
                    </td>
                    <td className="px-4 py-2 text-right">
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
        )}
      </div>
    </div>
  );
}
