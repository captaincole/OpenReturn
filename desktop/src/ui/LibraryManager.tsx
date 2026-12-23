/*
 * The list of library files with what each holds, and the actions on each:
 * switch a law library on or off, install a file, remove a file. The status bar
 * and Settings both show it.
 */
import { useState } from "react";
import type { DesktopSettings } from "../core/filingStore";
import type { CorpusLibrary, CorpusStatus, DesktopKernel } from "../kernel/types";
import {
  LIBRARY_NAMES,
  latestRelease,
  librariesOf,
  libraryIsOn,
  libraryVersion,
  sizeLabel,
  withLibraryOn,
} from "./libraryInfo";

export function LibraryManager(props: {
  kernel: DesktopKernel;
  corpusStatus: CorpusStatus | null;
  settings: DesktopSettings;
  onSaveSettings: (next: DesktopSettings) => Promise<void>;
  onLibrariesChanged: () => Promise<void>;
}) {
  const { kernel, corpusStatus, settings, onSaveSettings, onLibrariesChanged } = props;
  const [confirmRemove, setConfirmRemove] = useState<CorpusLibrary | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const libraries = librariesOf(corpusStatus);
  const managed = corpusStatus?.managed === true;

  async function install(library: CorpusLibrary) {
    setMessage(null);
    try {
      const installed = await kernel.corpus.installLibrary?.(library);
      if (installed) await onLibrariesChanged();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err));
    }
  }

  async function remove(library: CorpusLibrary) {
    setMessage(null);
    setConfirmRemove(null);
    try {
      await kernel.corpus.removeLibrary?.(library);
      await onLibrariesChanged();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err));
    }
  }

  if (libraries.length === 0) {
    return (
      <div className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
        No library files in this preview.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {libraries.map((lib) => {
        const names = LIBRARY_NAMES[lib.library];
        const optional = lib.library !== "corpus";
        const on = libraryIsOn(lib.library, settings);
        return (
          <div
            key={lib.library}
            className="rounded-lg border p-3"
            style={{ background: "var(--bg-canvas)" }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[14px] font-semibold">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{
                      background: lib.exists && on ? "var(--positive-fg)" : "var(--border-strong)",
                    }}
                  />
                  {names.short}
                </div>
                <div className="mt-0.5 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                  {names.long}
                </div>
              </div>
              {optional && lib.exists && (
                <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[12.5px]">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(event) =>
                      void onSaveSettings(
                        withLibraryOn(settings, lib.library, event.target.checked),
                      )
                    }
                  />
                  Search it
                </label>
              )}
            </div>

            <div className="mt-2 text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
              {lib.exists ? (
                <>
                  <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                    {libraryVersion(lib)}
                  </span>
                  {" · "}
                  {lib.docCount.toLocaleString()} documents · {lib.blockCount.toLocaleString()}{" "}
                  passages · {sizeLabel(lib.sizeBytes)}
                </>
              ) : (
                <>Not installed. The published file is {latestRelease(lib.library)}.</>
              )}
            </div>

            {managed && (
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  onClick={() => void install(lib.library)}
                  className="desktop-btn h-8 px-3 text-[12.5px]"
                >
                  {lib.exists ? "Replace from a file…" : "Add from a file…"}
                </button>
                {lib.exists && optional && confirmRemove !== lib.library && (
                  <button
                    onClick={() => setConfirmRemove(lib.library)}
                    className="desktop-btn h-8 px-3 text-[12.5px]"
                  >
                    Remove
                  </button>
                )}
                {confirmRemove === lib.library && (
                  <>
                    <button
                      onClick={() => void remove(lib.library)}
                      className="desktop-btn h-8 px-3 text-[12.5px]"
                      style={{ color: "var(--danger-fg)", borderColor: "var(--danger-fg)" }}
                    >
                      Delete the file
                    </button>
                    <button
                      onClick={() => setConfirmRemove(null)}
                      className="desktop-btn h-8 px-3 text-[12.5px]"
                    >
                      Keep it
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}

      {!managed && (
        <div className="text-[12.5px] leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
          This development run reads the repository&apos;s library files, so it cannot add or remove
          them. Use <span className="font-mono">npm run corpus</span> for that. A law library can
          still be switched off here.
        </div>
      )}
      {message && (
        <div className="text-[12.5px]" style={{ color: "var(--danger-fg)" }}>
          {message}
        </div>
      )}
    </div>
  );
}
