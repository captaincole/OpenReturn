import type { EngineEvaluationSummary } from "../../engine/engineClient";
import { AttachmentStatus } from "../AttachmentStatus";

export function RequiredAttachments(props: {
  attachments: EngineEvaluationSummary["attachments"];
  onAttachRequiredDoc: (attachmentKey: string, file: File) => void;
}) {
  const { attachments, onAttachRequiredDoc } = props;
  return (
    <div className="mt-7">
      <h2
        className="mb-3 text-[12.5px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Required Attachments ({attachments.length})
      </h2>
      <div className="divide-y rounded-xl border">
        {attachments.map((att) => (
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
            <AttachmentStatus attachment={att} onAttach={onAttachRequiredDoc} />
          </div>
        ))}
      </div>
    </div>
  );
}
