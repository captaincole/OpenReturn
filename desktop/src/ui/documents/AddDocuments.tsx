/* The panel at the top of Documents: the two pickers, and the place to drop files. */
import { useEffect, useRef, type RefObject } from "react";

function HiddenInput(props: {
  input: RefObject<HTMLInputElement | null>;
  accept?: string;
  onFiles: (files: File[]) => void;
}) {
  return (
    <input
      ref={props.input}
      type="file"
      multiple
      accept={props.accept}
      className="hidden"
      onChange={(event) => {
        const picked = Array.from(event.target.files ?? []);
        event.target.value = "";
        props.onFiles(picked);
      }}
    />
  );
}

export function AddDocuments(props: {
  dragOver: boolean;
  /** The computer's own file dialog is there; else the page's file inputs open one. */
  canPick: boolean;
  onPick: (folder: boolean) => void;
  onFiles: (files: File[]) => void;
}) {
  const { dragOver } = props;
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  /* A folder picker is a file input with this attribute; React has no prop for it. */
  useEffect(() => {
    folderInput.current?.setAttribute("webkitdirectory", "");
  }, []);

  function pick(folder: boolean) {
    if (props.canPick) props.onPick(folder);
    else (folder ? folderInput : fileInput).current?.click();
  }

  return (
    <div
      className="rounded-xl border border-dashed p-5"
      style={{
        background: dragOver ? "var(--bg-active)" : "var(--bg-panel)",
        borderColor: dragOver ? "var(--accent)" : undefined,
      }}
    >
      <div className="text-[16px] font-semibold">Add your tax documents</div>
      <p className="mt-1 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        Add files, or the whole folder where you keep them: W-2s, 1099s, 1098s, statements. The app
        keeps a copy on this computer and reads each file once. Then open a return and ask Cade to
        add the files that belong in it.
      </p>
      <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
        <button onClick={() => pick(true)} className="desktop-btn desktop-btn-primary">
          Add a folder
        </button>
        <button onClick={() => pick(false)} className="desktop-btn">
          Add files
        </button>
        <span className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
          or drop them here
        </span>
      </div>
      <HiddenInput input={fileInput} accept=".pdf,.png,.jpg,.jpeg,.webp" onFiles={props.onFiles} />
      <HiddenInput input={folderInput} onFiles={props.onFiles} />
    </div>
  );
}
