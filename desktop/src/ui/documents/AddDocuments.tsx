/* The panel at the top of Documents: the two pickers, and the place to drop files. */
import type { RefObject } from "react";

export function AddDocuments(props: {
  dragOver: boolean;
  fileInput: RefObject<HTMLInputElement | null>;
  folderInput: RefObject<HTMLInputElement | null>;
  onPick: (folder: boolean) => Promise<void>;
  onFiles: (files: File[]) => Promise<void>;
}) {
  const { dragOver, fileInput, folderInput } = props;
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
        keeps a copy on this computer, reads each file once, and each return takes the readings of
        its tax year.
      </p>
      <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
        <button onClick={() => void props.onPick(true)} className="desktop-btn desktop-btn-primary">
          Add a folder
        </button>
        <button onClick={() => void props.onPick(false)} className="desktop-btn">
          Add files
        </button>
        <span className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
          or drop them here
        </span>
      </div>
      <input
        ref={fileInput}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? []);
          event.target.value = "";
          void props.onFiles(picked);
        }}
      />
      <input
        ref={folderInput}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? []);
          event.target.value = "";
          void props.onFiles(picked);
        }}
      />
    </div>
  );
}
