import { useEffect, useRef } from "react";
import type { LibraryHit } from "../canonHost/librarySearch";
import type { AppModel } from "../core/state/appModel";
import type { SerializedFormSummary } from "../engine/engineClient";
import type { Navigation } from "../viewModels/navigation";
import { quickJump, type ScreenCommand } from "../viewModels/quickJump";
import type { NavSection } from "../viewModels/sections";
import { useViewModel } from "./useViewModel";

const ROW =
  "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[14px] hover:bg-[var(--bg-hover)]";

function GroupTitle(props: { children: string }) {
  return (
    <div
      className="px-3 py-1 text-[11px] font-semibold tracking-wider uppercase"
      style={{ color: "var(--text-tertiary)" }}
    >
      {props.children}
    </div>
  );
}

function ViewCommands(props: { screens: ScreenCommand[]; onPick: (section: NavSection) => void }) {
  if (props.screens.length === 0) return null;
  return (
    <div className="mb-2.5">
      <GroupTitle>Views</GroupTitle>
      {props.screens.map((cmd) => (
        <button key={cmd.id} onClick={() => props.onPick(cmd.id)} className={ROW}>
          <span>{cmd.label}</span>
          <span className="font-mono text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            {cmd.shortcut}
          </span>
        </button>
      ))}
    </div>
  );
}

function FormCommands(props: { forms: SerializedFormSummary[]; onPick: (formId: string) => void }) {
  if (props.forms.length === 0) return null;
  return (
    <div className="mb-2.5">
      <GroupTitle>Tax Forms</GroupTitle>
      {props.forms.map((form) => (
        <button key={form.formId} onClick={() => props.onPick(form.formId)} className={ROW}>
          <span>
            {form.title}{" "}
            <span className="font-mono text-[12px]" style={{ color: "var(--text-tertiary)" }}>
              ({form.formId})
            </span>
          </span>
          <span className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
            {form.required ? "Required" : "Optional"}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Passages of the library that hold the words. A hit opens the library, not the passage. */
function LibraryHits(props: { hits: LibraryHit[]; onPick: () => void }) {
  if (props.hits.length === 0) return null;
  return (
    <div>
      <GroupTitle>IRS and FTB texts</GroupTitle>
      {props.hits.map((hit) => (
        <button
          key={hit.blockId}
          onClick={props.onPick}
          className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[var(--bg-hover)]"
        >
          <div className="text-[14px] font-medium" style={{ color: "var(--accent-fg)" }}>
            {hit.citation}
          </div>
          <div className="line-clamp-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            {hit.text.slice(0, 200)}
          </div>
        </button>
      ))}
    </div>
  );
}

/** Shown while Quick Jump is open, so it opens each time with no words. */
export function CommandPalette({ model, nav }: { model: AppModel; nav: Navigation }) {
  const [state, actions] = useViewModel(() => quickJump(model, nav));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-20 backdrop-blur-[1px]"
      onClick={actions.close}
    >
      <div
        className="w-[620px] overflow-hidden rounded-xl border shadow-2xl"
        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center border-b px-4 py-3.5">
          <input
            ref={inputRef}
            value={state.query}
            onChange={(event) => actions.write(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") actions.close();
            }}
            placeholder="Jump to view, tax form, or search IRS/FTB corpus…"
            className="w-full bg-transparent text-[15px] outline-none"
            style={{ color: "var(--text-primary)" }}
          />
          <kbd
            className="rounded border px-2 py-0.5 font-mono text-[11px]"
            style={{ color: "var(--text-tertiary)", background: "var(--bg-subtle)" }}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-[460px] overflow-y-auto p-2">
          <ViewCommands screens={state.screens} onPick={actions.goTo} />
          <FormCommands forms={state.forms} onPick={actions.openForm} />
          <LibraryHits hits={state.hits} onPick={() => actions.goTo("library")} />
        </div>
      </div>
    </div>
  );
}
