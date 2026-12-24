/*
 * The "⋯" button of one return in the sidebar: rename it, or delete it. Deleting has no undo,
 * so a dialog names the return and what goes with it first.
 */
import { useEffect, useRef, useState } from "react";
import type { FilingRecord } from "../core/filingStore";
import { IconMore } from "./Icons";

const MENU_WIDTH = 190;
const MENU_HEIGHT = 92;

interface ReturnActions {
  filing: FilingRecord;
  onRename: (title: string) => Promise<void>;
  onDelete: () => Promise<void>;
}

/** Fixed to the window, because the sidebar's list scrolls and would cut the menu off. */
function menuPlace(button: HTMLElement): { left: number; top: number } {
  const { left, top, bottom } = button.getBoundingClientRect();
  const fitsBelow = bottom + MENU_HEIGHT < window.innerHeight;
  return { left, top: fitsBelow ? bottom + 4 : top - MENU_HEIGHT - 4 };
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

export function ReturnMenu(props: ReturnActions) {
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const closeDialog = () => setDialog(null);
  const choose = (next: "rename" | "delete") => {
    setPlace(null);
    setDialog(next);
  };
  const item =
    "block w-full rounded-lg px-2.5 py-2 text-left text-[13.5px] font-medium hover:bg-[var(--bg-hover)]";

  return (
    <>
      <button
        onClick={(event) => setPlace(menuPlace(event.currentTarget))}
        title="Rename or delete"
        aria-label={`Rename or delete ${props.filing.title}`}
        aria-haspopup="menu"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-[var(--bg-active)]"
        style={{ color: "var(--text-tertiary)" }}
      >
        <IconMore className="h-4 w-4" />
      </button>
      {place && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setPlace(null)}
          onKeyDown={(event) => event.key === "Escape" && setPlace(null)}
        >
          <div
            role="menu"
            onClick={(event) => event.stopPropagation()}
            className="absolute rounded-xl border p-1.5 shadow-2xl"
            style={{
              ...place,
              width: MENU_WIDTH,
              background: "var(--bg-panel)",
              borderColor: "var(--border-strong)",
            }}
          >
            <button autoFocus role="menuitem" className={item} onClick={() => choose("rename")}>
              Rename…
            </button>
            <button
              role="menuitem"
              className={item}
              style={{ color: "var(--danger-fg)" }}
              onClick={() => choose("delete")}
            >
              Delete this return…
            </button>
          </div>
        </div>
      )}
      {dialog === "rename" && <RenameDialog {...props} onClose={closeDialog} />}
      {dialog === "delete" && <DeleteDialog {...props} onClose={closeDialog} />}
    </>
  );
}
