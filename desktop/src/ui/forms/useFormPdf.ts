import { useEffect, useState } from "react";
import { inputsChangedAt as inputsChangedNow } from "../../core/draftStatus";
import type { FilingRecord, FilingStore } from "../../core/filingStore";
import type {
  EngineEvaluationSummary,
  ProtectedEngineClient,
  RenderedPdfResult,
  SerializedFormSummary,
} from "../../engine/engineClient";
import type { DesktopKernel } from "../../kernel/types";
import { useObjectUrl } from "../useObjectUrl";
import { useShown } from "../useShown";

const problemText = (err: unknown) =>
  `Render error: ${err instanceof Error ? err.message : String(err)}`;

const ANSWER_CHANGED = "An answer changed while the form was filled. Fill it again.";

function filledStatus(rendered: RenderedPdfResult): string {
  return `Filled in ${rendered.elapsedMs} ms · ${Math.round(rendered.pdfBytes.byteLength / 1024)} KB · ${rendered.warnings.length} warnings`;
}

const filenameOf = (taxYear: number, form: SerializedFormSummary) =>
  `${taxYear}-${form.formId}.pdf`;

function saveDraft(
  store: FilingStore,
  filing: FilingRecord,
  taxYear: number,
  form: SerializedFormSummary,
  bytes: Uint8Array,
) {
  return store.saveUserDocument({
    filingId: filing.id,
    category: "drafts",
    filename: filenameOf(taxYear, form),
    mimeType: "application/pdf",
    bytes,
    draftOf: { formId: form.shortId, taxYear },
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
  /** Reads the return again: a draft was saved, or an answer changed. */
  onSavedDraft: () => void;
}

/* The engine fills from the return it computed last: null when that is not this one any more. */
async function fill(
  { kernel, engineClient }: FormPdfSource,
  form: SerializedFormSummary,
  taxYear: number,
  stillOpen: () => boolean,
) {
  const blank = await kernel.blobs.loadBlankPdf(taxYear, form.relativeDir);
  return stillOpen() ? engineClient.renderForm(form.formId, blank) : null;
}

/** The filled PDF of the open form: its bytes, a URL to show it, and the line that says what happened. */
export function useFormPdf(
  source: FormPdfSource,
  activeForm: SerializedFormSummary | undefined,
  onFilled: () => void,
) {
  const { kernel, store, filing, summary, inputsChangedAt, onSavedDraft } = source;
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const pdfUrl = useObjectUrl(pdfBytes);
  const returnShown = useShown(filing?.id);
  const formShown = useShown(activeForm?.formId);

  useEffect(() => {
    setPdfBytes(null);
    setPdfStatus(null);
  }, [activeForm?.formId, filing?.id, inputsChangedAt]);

  async function renderSelectedPdf() {
    if (!activeForm || !filing || summary?.filingId !== filing.id) return;
    setRendering(true);
    setPdfStatus(null);
    try {
      const stillOpen = () => returnShown(filing.id);
      const rendered = await fill(source, activeForm, summary.taxYear, stillOpen);
      if (!rendered) return;
      /* A draft counts as current when it is newer than the last answer, so an old one is not kept. */
      if ((await inputsChangedNow(filing.id)) !== inputsChangedAt) {
        if (formShown(activeForm.formId)) setPdfStatus(ANSWER_CHANGED);
        onSavedDraft();
        return;
      }
      if (stillOpen() && formShown(activeForm.formId)) {
        setPdfBytes(rendered.pdfBytes);
        onFilled();
        setPdfStatus(filledStatus(rendered));
      }
      await saveDraft(store, filing, summary.taxYear, activeForm, rendered.pdfBytes);
      onSavedDraft();
    } catch (err) {
      if (formShown(activeForm.formId)) setPdfStatus(problemText(err));
    } finally {
      setRendering(false);
    }
  }

  async function exportPdf() {
    if (!pdfBytes || !activeForm || !kernel.blobs.saveExportPdf) return;
    const filename = filenameOf(summary?.taxYear ?? 2025, activeForm);
    const saved = await kernel.blobs.saveExportPdf(filename, pdfBytes);
    if (saved) setPdfStatus(`Exported to ${saved}`);
  }

  return { pdfUrl, pdfBytes, pdfStatus, rendering, renderSelectedPdf, exportPdf };
}
