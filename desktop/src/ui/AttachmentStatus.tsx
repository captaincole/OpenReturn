import type { EngineEvaluationSummary } from "../engine/engineClient";

/** One required attachment: its "Attached" badge, or the button that takes the file. */
export function AttachmentStatus(props: {
  attachment: EngineEvaluationSummary["attachments"][number];
  onAttach: (attachmentKey: string, file: File) => void;
}) {
  const { attachment: att, onAttach } = props;
  return att.documentId ? (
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
          if (file) onAttach(att.key, file);
          event.target.value = "";
        }}
      />
    </label>
  );
}
