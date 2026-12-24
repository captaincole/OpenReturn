/*
 * The two small buttons of one return in the sidebar: a pencil renames it, a bin deletes it.
 * Deleting has no undo, so a dialog names the return and what goes with it first.
 */
import { useEffect, useRef, useState } from "react";
import type { FilingRecord } from "../core/filingStore";
import { IconPencil, IconTrash } from "./Icons";

interface ReturnActions {
  filing: FilingRecord;
  onRename: (title: string) => Promise<void>;
  onDelete: () => Promise<void>;
}

function Dialog(props: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={props.onClose}
      aria-label={props.title}
      className="m-auto w-[440px] rounded-2xl border p-6 shadow-2xl backdrop:bg-black/30"
      style={{
        background: "var(--bg-panel)",
        borderColor: "var(--border-strong)",
        color: "var(--text-primary)",
      }}
    >
      <h2 className="text-[17px] font-semibold break-words">{props.title}</h2>
      {props.children}
    </dialog>
  );
}

/** Runs the action once, and keeps the dialog open with the reason when it fails. */
function useAction(action: () => Promise<void>, onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    setBusy(true);
    setError(null);
    try {
      await action();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function ErrorLine(props: { text: string | null }) {
  if (!props.text) return null;
  return (
    <p className="mt-3 text-[13px]" style={{ color: "var(--danger-fg)" }}>
      {props.text}
    </p>
  );
}

function RenameDialog(props: ReturnActions & { onClose: () => void }) {
  const [title, setTitle] = useState(props.filing.title);
  const { busy, error, run } = useAction(() => props.onRename(title.trim()), props.onClose);
  return (
    <Dialog title="Rename this return" onClose={props.onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run();
        }}
      >
        <input
          autoFocus
          value={title}
          maxLength={80}
          onChange={(event) => setTitle(event.target.value)}
          onFocus={(event) => event.target.select()}
          aria-label="Name of the return"
          className="desktop-input mt-4 w-full"
        />
        <ErrorLine text={error} />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={props.onClose} className="desktop-btn">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || title.trim() === ""}
            className="desktop-btn desktop-btn-primary"
          >
            Save the name
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog(props: ReturnActions & { onClose: () => void }) {
  const { busy, error, run } = useAction(props.onDelete, props.onClose);
  return (
    <Dialog title={`Delete “${props.filing.title}”?`} onClose={props.onClose}>
      <p className="mt-3 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        This removes its answers and decisions, the files you gave Cade in it, its filled forms, and
        both conversations with Cade. You cannot undo it.
      </p>
      <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        Your other returns and the files in Documents stay.
      </p>
      <ErrorLine text={error} />
      <div className="mt-5 flex justify-end gap-2">
        <button autoFocus onClick={props.onClose} className="desktop-btn">
          Cancel
        </button>
        <button
          onClick={() => void run()}
          disabled={busy}
          className="desktop-btn"
          style={{ background: "var(--danger-bg)", color: "var(--danger-fg)" }}
        >
          {busy ? "Deleting…" : "Delete this return"}
        </button>
      </div>
    </Dialog>
  );
}

export function ReturnButtons(props: ReturnActions) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const closeDialog = () => setDialog(null);
  const { title } = props.filing;
  const look =
    "flex h-7 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--bg-active)]";

  return (
    <>
      <button
        onClick={() => setDialog("rename")}
        title="Rename this return"
        aria-label={`Rename ${title}`}
        className={`${look} hover:text-[var(--text-primary)]`}
      >
        <IconPencil className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={() => setDialog("delete")}
        title="Delete this return"
        aria-label={`Delete ${title}`}
        className={`${look} hover:text-[var(--danger-fg)]`}
      >
        <IconTrash className="h-3.5 w-3.5" />
      </button>
      {dialog === "rename" && <RenameDialog {...props} onClose={closeDialog} />}
      {dialog === "delete" && <DeleteDialog {...props} onClose={closeDialog} />}
    </>
  );
}
