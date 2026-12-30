/*
 * The list of library files with what each holds, and the actions on each:
 * switch a law library on or off, install a file, remove a file. The status bar
 * and Settings both show it.
 */
import { useState } from "react";
import type { AppModel } from "../core/state/appModel";
import type { CorpusLibrary } from "../kernel/types";
import { libraryManager, type LibraryFile } from "../viewModels/libraryManager";
import { useViewModel } from "./useViewModel";

function sizeLabel(bytes: number): string {
  const megabytes = bytes / (1024 * 1024);
  return megabytes >= 1000 ? `${(megabytes / 1024).toFixed(2)} GB` : `${megabytes.toFixed(0)} MB`;
}

/* Install, replace or remove one library file. A removal is confirmed first. */
function LibraryFileActions(props: {
  library: LibraryFile;
  confirming: boolean;
  onConfirming: (confirming: boolean) => void;
  onInstall: () => void;
  onRemove: () => void;
}) {
  const { library: lib, confirming } = props;
  return (
    <div className="mt-2.5 flex items-center gap-2">
      <button onClick={props.onInstall} className="desktop-btn h-8 px-3 text-[12.5px]">
        {lib.exists ? "Replace from a file…" : "Add from a file…"}
      </button>
      {lib.exists && lib.optional && !confirming && (
        <button
          onClick={() => props.onConfirming(true)}
          className="desktop-btn h-8 px-3 text-[12.5px]"
        >
          Remove
        </button>
      )}
      {confirming && (
        <>
          <button
            onClick={props.onRemove}
            className="desktop-btn h-8 px-3 text-[12.5px]"
            style={{ color: "var(--danger-fg)", borderColor: "var(--danger-fg)" }}
          >
            Delete the file
          </button>
          <button
            onClick={() => props.onConfirming(false)}
            className="desktop-btn h-8 px-3 text-[12.5px]"
          >
            Keep it
          </button>
        </>
      )}
    </div>
  );
}

function LibraryCard(props: {
  library: LibraryFile;
  /** This app can add and remove the files. */
  managed: boolean;
  confirming: boolean;
  onSwitch: (on: boolean) => void;
  onConfirming: (confirming: boolean) => void;
  onInstall: () => void;
  onRemove: () => void;
}) {
  const { library: lib } = props;
  return (
    <div className="rounded-lg border p-3" style={{ background: "var(--bg-canvas)" }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{
                background: lib.exists && lib.on ? "var(--positive-fg)" : "var(--border-strong)",
              }}
            />
            {lib.shortName}
          </div>
          <div className="mt-0.5 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
            {lib.longName}
          </div>
        </div>
        {lib.optional && lib.exists && (
          <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[12.5px]">
            <input
              type="checkbox"
              checked={lib.on}
              onChange={(event) => props.onSwitch(event.target.checked)}
            />
            Search it
          </label>
        )}
      </div>

      <div className="mt-2 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
        {lib.exists ? (
          <>
            <span className="font-medium" style={{ color: "var(--text-primary)" }}>
              {lib.version}
            </span>
            {" · "}
            {lib.docCount.toLocaleString()} documents · {lib.blockCount.toLocaleString()} passages ·{" "}
            {sizeLabel(lib.sizeBytes)}
          </>
        ) : (
          <>Not installed. The published file is {lib.published}.</>
        )}
      </div>

      {props.managed && (
        <LibraryFileActions
          library={lib}
          confirming={props.confirming}
          onConfirming={props.onConfirming}
          onInstall={props.onInstall}
          onRemove={props.onRemove}
        />
      )}
    </div>
  );
}

export function LibraryManager({ model }: { model: AppModel }) {
  const [{ files, managed }, actions] = useViewModel(() => libraryManager(model));
  const [confirmRemove, setConfirmRemove] = useState<CorpusLibrary | null>(null);

  if (files.length === 0) {
    return (
      <div className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
        No library files in this preview.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {files.map((file) => (
        <LibraryCard
          key={file.library}
          library={file}
          managed={managed}
          confirming={confirmRemove === file.library}
          onSwitch={(on) => actions.switchOn(file.library, on)}
          onConfirming={(confirming) => setConfirmRemove(confirming ? file.library : null)}
          onInstall={() => actions.install(file.library)}
          onRemove={() => {
            setConfirmRemove(null);
            actions.remove(file.library);
          }}
        />
      ))}

      {!managed && (
        <div className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
          This development run reads the repository&apos;s library files, so it cannot add or remove
          them. Use <span className="font-mono">npm run corpus</span> for that. A law library can
          still be switched off here.
        </div>
      )}
    </div>
  );
}
