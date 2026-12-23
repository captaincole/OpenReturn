/*
 * The documents Cade asked for in this conversation, each with its own upload button. A
 * file that comes through a card marks that card, so two W-2 cards close one at a time.
 */
import type { RequestedActionRecord } from "../core/filingStore";

function UploadCard(props: {
  action: RequestedActionRecord;
  busy: boolean;
  canRead: boolean;
  onUpload: (file: File) => void;
  onSkip: () => void;
}) {
  const { action, busy, canRead, onUpload, onSkip } = props;
  const processing = action.status === "processing";
  return (
    <div
      className="flex items-center justify-between gap-4 rounded-lg border px-3.5 py-2.5 text-[13.5px]"
      style={{ background: "var(--bg-canvas)" }}
    >
      <div className="min-w-0">
        <div className="font-medium">{action.title}</div>
        <div className="mt-0.5 text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
          {processing ? "Cade is reviewing this…" : action.detail}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {action.kind === "upload" && !processing && !busy && canRead && (
          <label className="desktop-btn cursor-pointer">
            <span>Upload</span>
            <input
              type="file"
              accept="application/pdf,image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onUpload(file);
                event.target.value = "";
              }}
            />
          </label>
        )}
        <button
          onClick={onSkip}
          disabled={busy}
          className="text-[13px] hover:underline"
          style={{ color: "var(--text-tertiary)" }}
        >
          {processing ? "Cancel" : "Skip"}
        </button>
      </div>
    </div>
  );
}

export function UploadCards(props: {
  actions: RequestedActionRecord[];
  conversation: "return" | "deductions";
  /** Cade is working. */
  busy: boolean;
  /** A model is connected, so Cade can read a file. */
  canRead: boolean;
  onUpload: (action: RequestedActionRecord, file: File) => void;
  onSkip: (action: RequestedActionRecord) => void;
}) {
  const waiting = props.actions.filter(
    (action) =>
      action.conversation === props.conversation &&
      (action.status === "open" || action.status === "processing"),
  );
  if (waiting.length === 0) return null;
  return (
    <div className="mb-2.5 max-h-52 space-y-2 overflow-y-auto">
      {waiting.map((action) => (
        <UploadCard
          key={action.id}
          action={action}
          busy={props.busy}
          canRead={props.canRead}
          onUpload={(file) => props.onUpload(action, file)}
          onSkip={() => props.onSkip(action)}
        />
      ))}
    </div>
  );
}
