/* Where the person writes to Cade: the file that goes with the message, and the message. */
import { IconUpload } from "../Icons";

function PendingFile(props: { file: File; onRemove: () => void }) {
  const { name, size } = props.file;
  return (
    <div
      className="mb-2.5 flex items-center justify-between rounded-lg border px-3.5 py-2 text-[13.5px]"
      style={{ background: "var(--bg-canvas)" }}
    >
      <span>Attached: {`${name} (${Math.round(size / 1024)} KB)`}</span>
      <button
        onClick={props.onRemove}
        className="text-[13px] hover:underline"
        style={{ color: "var(--text-tertiary)" }}
      >
        Remove
      </button>
    </div>
  );
}

function AttachButton(props: { onFile: (file: File) => void }) {
  return (
    <label
      className="desktop-btn h-9 shrink-0 cursor-pointer border-0"
      style={{ background: "var(--bg-panel)" }}
      title="Attach W-2, 1099, or 1098 PDF/image"
    >
      <IconUpload className="h-4 w-4" />
      <span>Attach</span>
      <input
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) props.onFile(file);
          event.target.value = "";
        }}
      />
    </label>
  );
}

export function Composer(props: {
  conversation: "return" | "deductions";
  input: string;
  onInput: (input: string) => void;
  pendingFile: File | null;
  onAttach: (file: File) => void;
  onRemoveFile: () => void;
  busy: boolean;
  onSend: () => void;
}) {
  const { input, pendingFile, busy } = props;
  return (
    <>
      {pendingFile && <PendingFile file={pendingFile} onRemove={props.onRemoveFile} />}
      <form
        className="flex items-center gap-2.5 rounded-xl border p-2 shadow-sm"
        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
        onSubmit={(event) => {
          event.preventDefault();
          props.onSend();
        }}
      >
        <AttachButton onFile={props.onAttach} />
        <input
          value={input}
          onChange={(event) => props.onInput(event.target.value)}
          placeholder={
            props.conversation === "deductions"
              ? "Answer Cade's deductions question or list an expense…"
              : "Reply to Cade, or drop a tax PDF anywhere…"
          }
          className="h-9 flex-1 bg-transparent px-2 text-[15px] outline-none"
          style={{ color: "var(--text-primary)" }}
        />
        <button
          type="submit"
          disabled={busy || (!input.trim() && !pendingFile)}
          className="desktop-btn desktop-btn-primary h-9 shrink-0 px-4"
        >
          {busy ? "Working…" : "Send"}
        </button>
      </form>
    </>
  );
}
