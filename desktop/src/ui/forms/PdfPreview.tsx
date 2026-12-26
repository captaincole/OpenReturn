import type { SerializedFormSummary } from "../../engine/engineClient";

export function PdfPreview(props: {
  form: SerializedFormSummary;
  pdfUrl: string | null;
  rendering: boolean;
  onFill: () => void;
}) {
  const { form, pdfUrl, rendering, onFill } = props;
  return pdfUrl ? (
    <iframe title={form.title} src={pdfUrl} className="h-full w-full flex-1 bg-white" />
  ) : (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="text-[15px]" style={{ color: "var(--text-secondary)" }}>
        Generate the filled official {form.title} PDF inside the isolated engine Worker.
      </div>
      <button onClick={onFill} disabled={rendering} className="desktop-btn desktop-btn-primary">
        {rendering ? "Filling PDF…" : `Fill ${form.title} PDF`}
      </button>
    </div>
  );
}
