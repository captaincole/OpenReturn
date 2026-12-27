import type { SerializedFormSummary } from "../../engine/engineClient";
import type { FormMode } from "../../viewModels/formsScreen";

export function FormHeader(props: {
  form: SerializedFormSummary;
  mode: FormMode;
  onMode: (mode: FormMode) => void;
  pdfStatus: string | null;
  rendering: boolean;
  /** This form has a filled PDF already. */
  filled: boolean;
  onFill: () => void;
  /** Null when there is no PDF to save, or no way to save one. */
  onExport: (() => void) | null;
}) {
  const { form, mode, onMode, pdfStatus, rendering, filled, onFill, onExport } = props;
  return (
    <div
      className="flex items-center justify-between gap-3 border-b px-5 py-3"
      style={{ background: "var(--bg-toolbar)" }}
    >
      <div className="min-w-0">
        <div className="truncate text-[15px] font-semibold">{form.title}</div>
        <div className="truncate text-[13px]" style={{ color: "var(--text-tertiary)" }}>
          {pdfStatus ?? form.mustFileReason ?? form.formId}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <div
          className="inline-flex rounded-lg border p-1 text-[13px]"
          style={{ background: "var(--bg-subtle)" }}
        >
          {(["lines", "pdf"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => onMode(tab)}
              className="rounded-md px-3 py-1 font-medium"
              style={{
                background: mode === tab ? "var(--bg-canvas)" : "transparent",
                color: mode === tab ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              {tab === "lines" ? "Line Values" : "PDF Preview"}
            </button>
          ))}
        </div>

        <button onClick={onFill} disabled={rendering} className="desktop-btn desktop-btn-primary">
          {rendering ? "Filling PDF…" : filled ? "Re-fill PDF" : "Fill PDF"}
        </button>

        {onExport && (
          <button onClick={onExport} className="desktop-btn">
            Save As…
          </button>
        )}
      </div>
    </div>
  );
}
