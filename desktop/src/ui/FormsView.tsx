import { useState } from "react";
import type { FilingRecord, FilingStore } from "../core/filingStore";
import type {
  EngineEvaluationSummary,
  ProtectedEngineClient,
  SerializedFormSummary,
} from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import { FormHeader, type FormMode } from "./forms/FormHeader";
import { FormLines } from "./forms/FormLines";
import { FormList } from "./forms/FormList";
import { PdfPreview } from "./forms/PdfPreview";
import { useFormPdf } from "./forms/useFormPdf";

export function FormsView(props: {
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord | null;
  engineClient: ProtectedEngineClient;
  summary: EngineEvaluationSummary | null;
  /** The last change of an answer: a PDF filled before it is not the current return. */
  inputsChangedAt: string | null;
  selectedFormId: string;
  onSelectForm: (formId: string) => void;
  onSavedDraft: () => void;
}) {
  const { kernel, summary, selectedFormId, onSelectForm } = props;

  const [mode, setMode] = useState<FormMode>("lines");
  const [lineFilter, setLineFilter] = useState("");
  const [showAllForms, setShowAllForms] = useState(false);

  const forms = summary?.forms ?? [];
  const visibleForms = showAllForms ? forms : forms.filter((form) => form.required);
  const activeForm: SerializedFormSummary | undefined =
    forms.find((form) => form.formId === selectedFormId) ?? visibleForms[0] ?? forms[0];

  const { pdfUrl, pdfBytes, pdfStatus, rendering, renderSelectedPdf, exportPdf } = useFormPdf(
    props,
    activeForm,
    () => setMode("pdf"),
  );
  const canExport = pdfBytes && kernel.blobs.saveExportPdf;

  return (
    <div className="flex h-full overflow-hidden">
      <FormList
        forms={forms}
        visibleForms={visibleForms}
        activeForm={activeForm}
        showAllForms={showAllForms}
        onToggleAllForms={() => setShowAllForms((previous) => !previous)}
        onSelectForm={onSelectForm}
      />

      {/* Center form detail / PDF viewer */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {activeForm ? (
          <>
            <FormHeader
              form={activeForm}
              mode={mode}
              onMode={setMode}
              pdfStatus={pdfStatus}
              rendering={rendering}
              filled={pdfUrl !== null}
              onFill={() => void renderSelectedPdf()}
              onExport={canExport ? () => void exportPdf() : null}
            />

            {mode === "pdf" ? (
              <PdfPreview
                form={activeForm}
                pdfUrl={pdfUrl}
                rendering={rendering}
                onFill={() => void renderSelectedPdf()}
              />
            ) : (
              <FormLines form={activeForm} lineFilter={lineFilter} onLineFilter={setLineFilter} />
            )}
          </>
        ) : (
          <div
            className="flex flex-1 items-center justify-center text-[14px]"
            style={{ color: "var(--text-tertiary)" }}
          >
            Select a form to inspect its lines and filled PDF.
          </div>
        )}
      </div>
    </div>
  );
}
