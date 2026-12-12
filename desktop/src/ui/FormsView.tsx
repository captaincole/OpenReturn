import { useEffect, useState } from "react";
import type { FilingRecord, FilingStore } from "../core/filingStore";
import type {
  EngineEvaluationSummary,
  ProtectedEngineClient,
  SerializedFormSummary,
} from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import { formatValuePreview } from "./format";

export function FormsView(props: {
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord | null;
  engineClient: ProtectedEngineClient;
  summary: EngineEvaluationSummary | null;
  selectedFormId: string;
  onSelectForm: (formId: string) => void;
  onSavedDraft: () => void;
}) {
  const {
    kernel,
    store,
    filing,
    engineClient,
    summary,
    selectedFormId,
    onSelectForm,
    onSavedDraft,
  } = props;

  const [mode, setMode] = useState<"lines" | "pdf">("lines");
  const [lineFilter, setLineFilter] = useState("");
  const [showAllForms, setShowAllForms] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);

  const forms = summary?.forms ?? [];
  const visibleForms = showAllForms ? forms : forms.filter((f) => f.required);
  const activeForm: SerializedFormSummary | undefined =
    forms.find((f) => f.formId === selectedFormId) ?? visibleForms[0] ?? forms[0];

  useEffect(() => {
    setPdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPdfBytes(null);
    setPdfStatus(null);
  }, [activeForm?.formId, filing?.id]);

  async function renderSelectedPdf() {
    if (!activeForm || !summary) return;
    setRendering(true);
    setPdfStatus(null);
    try {
      const blank = await kernel.blobs.loadBlankPdf(summary.taxYear, activeForm.relativeDir);
      const rendered = await engineClient.renderForm(activeForm.formId, blank);
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      const blob = new Blob([rendered.pdfBytes.slice().buffer], { type: "application/pdf" });
      setPdfUrl(URL.createObjectURL(blob));
      setPdfBytes(rendered.pdfBytes);
      setMode("pdf");
      setPdfStatus(
        `Filled in ${rendered.elapsedMs} ms · ${Math.round(rendered.pdfBytes.byteLength / 1024)} KB · ${rendered.warnings.length} warnings`,
      );
      if (filing) {
        await store.saveUserDocument({
          filingId: filing.id,
          category: "drafts",
          filename: `${summary.taxYear}-${activeForm.formId}.pdf`,
          mimeType: "application/pdf",
          bytes: rendered.pdfBytes,
        });
        onSavedDraft();
      }
    } catch (err) {
      setPdfStatus(`Render error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setRendering(false);
    }
  }

  async function exportPdf() {
    if (!pdfBytes || !activeForm || !kernel.blobs.saveExportPdf) return;
    const saved = await kernel.blobs.saveExportPdf(
      `${summary?.taxYear ?? 2025}-${activeForm.formId}.pdf`,
      pdfBytes,
    );
    if (saved) setPdfStatus(`Exported to ${saved}`);
  }

  const filteredFields = (activeForm?.fields ?? []).filter((f) => {
    if (!lineFilter.trim()) return true;
    const q = lineFilter.toLowerCase();
    return (
      f.fieldId.toLowerCase().includes(q) ||
      f.label.toLowerCase().includes(q) ||
      formatValuePreview(f.value).toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-full overflow-hidden">
      {/* Inner form source list */}
      <div
        className="flex w-60 shrink-0 flex-col border-r"
        style={{ background: "var(--bg-inspector)" }}
      >
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            {showAllForms ? `All Forms (${forms.length})` : `Required (${visibleForms.length})`}
          </span>
          <button
            onClick={() => setShowAllForms((v) => !v)}
            className="text-[11px] hover:underline"
            style={{ color: "var(--accent-fg)" }}
          >
            {showAllForms ? "Required only" : "Show all"}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5">
          {visibleForms.map((form) => {
            const selected = activeForm?.formId === form.formId;
            return (
              <button
                key={form.formId}
                onClick={() => onSelectForm(form.formId)}
                className="mb-0.5 flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left"
                style={{
                  background: selected ? "var(--bg-active)" : "transparent",
                  color: selected ? "var(--accent-fg)" : "var(--text-primary)",
                }}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium">{form.title}</div>
                  <div className="text-[10.5px] uppercase" style={{ color: "var(--text-tertiary)" }}>
                    {form.jurisdiction} · {form.populatedFieldCount} lines
                  </div>
                </div>
                {form.required && (
                  <span
                    className="ml-2 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: "var(--accent)" }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center form detail / PDF viewer */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {activeForm ? (
          <>
            <div
              className="flex items-center justify-between gap-3 border-b px-4 py-2"
              style={{ background: "var(--bg-toolbar)" }}
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold">{activeForm.title}</div>
                <div className="truncate text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                  {pdfStatus ?? activeForm.mustFileReason ?? activeForm.formId}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {/* Segmented control */}
                <div
                  className="inline-flex rounded-md border p-0.5 text-[11px]"
                  style={{ background: "var(--bg-subtle)" }}
                >
                  {(["lines", "pdf"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setMode(tab)}
                      className="rounded px-2.5 py-0.5 font-medium"
                      style={{
                        background: mode === tab ? "var(--bg-canvas)" : "transparent",
                        color: mode === tab ? "var(--text-primary)" : "var(--text-secondary)",
                      }}
                    >
                      {tab === "lines" ? "Line Values" : "PDF Preview"}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => void renderSelectedPdf()}
                  disabled={rendering}
                  className="desktop-btn desktop-btn-primary"
                >
                  {rendering ? "Filling PDF…" : pdfUrl ? "Re-fill PDF" : "Fill PDF"}
                </button>

                {pdfBytes && kernel.blobs.saveExportPdf && (
                  <button onClick={() => void exportPdf()} className="desktop-btn">
                    Save As…
                  </button>
                )}
              </div>
            </div>

            {mode === "pdf" ? (
              pdfUrl ? (
                <iframe
                  title={activeForm.title}
                  src={pdfUrl}
                  className="h-full w-full flex-1 bg-white"
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                  <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    Generate the filled official {activeForm.title} PDF inside the isolated engine
                    Worker.
                  </div>
                  <button
                    onClick={() => void renderSelectedPdf()}
                    disabled={rendering}
                    className="desktop-btn desktop-btn-primary"
                  >
                    {rendering ? "Filling PDF…" : `Fill ${activeForm.title} PDF`}
                  </button>
                </div>
              )
            ) : (
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="border-b px-4 py-2">
                  <input
                    value={lineFilter}
                    onChange={(e) => setLineFilter(e.target.value)}
                    placeholder={`Filter ${activeForm.populatedFieldCount} populated lines by id, label, or value…`}
                    className="desktop-input w-full max-w-sm"
                  />
                </div>
                <div className="flex-1 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
                      <tr style={{ color: "var(--text-secondary)" }}>
                        <th className="px-4 py-2 font-medium">Field ID</th>
                        <th className="px-4 py-2 font-medium">Label</th>
                        <th className="px-4 py-2 text-right font-medium">Value</th>
                        <th className="px-4 py-2 font-medium">Derivation Rationale</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredFields.map((field) => (
                        <tr key={field.fieldId} className="hover:bg-[var(--bg-hover)]">
                          <td className="px-4 py-2 font-mono text-[11px]" style={{ color: "var(--text-secondary)" }}>
                            {field.fieldId}
                          </td>
                          <td className="px-4 py-2">{field.label}</td>
                          <td className="tabular-nums px-4 py-2 text-right font-medium">
                            {formatValuePreview(field.value)}
                          </td>
                          <td className="max-w-xs truncate px-4 py-2 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                            {field.rationale ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-xs" style={{ color: "var(--text-tertiary)" }}>
            Select a form to inspect its lines and filled PDF.
          </div>
        )}
      </div>
    </div>
  );
}
