import { useEffect, useState } from "react";
import { draftFilename } from "../../core/draftStatus";
import type { FilingRecord, FilingStore } from "../../core/filingStore";
import type {
  EngineEvaluationSummary,
  ProtectedEngineClient,
  RenderedPdfResult,
  SerializedFormSummary,
} from "../../engine/engineClient";
import type { DesktopKernel } from "../../kernel/types";

function filledStatus(rendered: RenderedPdfResult): string {
  return `Filled in ${rendered.elapsedMs} ms · ${Math.round(rendered.pdfBytes.byteLength / 1024)} KB · ${rendered.warnings.length} warnings`;
}

function toObjectUrl(bytes: Uint8Array): string {
  const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
  return URL.createObjectURL(blob);
}

function saveDraft(
  store: FilingStore,
  filing: FilingRecord,
  summary: EngineEvaluationSummary,
  form: SerializedFormSummary,
  bytes: Uint8Array,
) {
  return store.saveUserDocument({
    filingId: filing.id,
    category: "drafts",
    filename: draftFilename(summary, form.formId),
    mimeType: "application/pdf",
    bytes,
    draftOf: { formId: form.shortId, taxYear: summary.taxYear },
  });
}

interface FormPdfSource {
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord | null;
  engineClient: ProtectedEngineClient;
  summary: EngineEvaluationSummary | null;
  /** The last change of an answer: a PDF filled before it is not the current return. */
  inputsChangedAt: string | null;
  onSavedDraft: () => void;
}

/** The filled PDF of the open form: its bytes, its object URL and the line that says what happened. */
export function useFormPdf(
  source: FormPdfSource,
  activeForm: SerializedFormSummary | undefined,
  onFilled: () => void,
) {
  const { kernel, store, filing, engineClient, summary, inputsChangedAt, onSavedDraft } = source;
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    setPdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPdfBytes(null);
    setPdfStatus(null);
  }, [activeForm?.formId, filing?.id, inputsChangedAt]);

  async function renderSelectedPdf() {
    if (!activeForm || !summary) return;
    setRendering(true);
    setPdfStatus(null);
    try {
      const blank = await kernel.blobs.loadBlankPdf(summary.taxYear, activeForm.relativeDir);
      const rendered = await engineClient.renderForm(activeForm.formId, blank);
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      setPdfUrl(toObjectUrl(rendered.pdfBytes));
      setPdfBytes(rendered.pdfBytes);
      onFilled();
      setPdfStatus(filledStatus(rendered));
      if (filing) {
        await saveDraft(store, filing, summary, activeForm, rendered.pdfBytes);
        onSavedDraft();
      }
    } catch (err) {
      setPdfStatus(`Render error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setRendering(false);
    }
  }

  async function exportPdf() {
    if (!pdfBytes || !summary || !activeForm || !kernel.blobs.saveExportPdf) return;
    const saved = await kernel.blobs.saveExportPdf(
      draftFilename(summary, activeForm.formId),
      pdfBytes,
    );
    if (saved) setPdfStatus(`Exported to ${saved}`);
  }

  return { pdfUrl, pdfBytes, pdfStatus, rendering, renderSelectedPdf, exportPdf };
}
