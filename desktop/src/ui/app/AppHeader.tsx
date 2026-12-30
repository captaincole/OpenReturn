/* The toolbar above the screen: where you are, Quick Jump, and the inspector's button. */
import type { FilingRecord } from "../../core/filingStore";
import { RETURN_SECTIONS, SECTION_TITLES, type NavSection } from "../../viewModels/sections";
import { IconInspector } from "../Icons";

export function AppHeader(props: {
  section: NavSection;
  filing: FilingRecord | null;
  inspectorShown: boolean;
  onOpenSummary: () => void;
  onOpenPalette: () => void;
  onToggleInspector: () => void;
}) {
  const { section, filing, inspectorShown } = props;
  return (
    <header
      data-tauri-drag-region
      className="desktop-chrome flex h-13 shrink-0 items-center justify-between border-b px-5"
      style={{ background: "var(--bg-toolbar)" }}
    >
      <div className="flex items-center gap-2.5">
        {filing && RETURN_SECTIONS.includes(section) && (
          <>
            <button
              onClick={props.onOpenSummary}
              className="text-[16px] font-semibold hover:underline"
            >
              {filing.title}
            </button>
            <span className="text-[15px]" style={{ color: "var(--text-tertiary)" }}>
              ›
            </span>
          </>
        )}
        <h1
          className="text-[16px] font-semibold"
          style={{
            color: RETURN_SECTIONS.includes(section) ? "var(--text-secondary)" : undefined,
          }}
        >
          {SECTION_TITLES[section]}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={props.onOpenPalette}
          className="desktop-btn h-8.5 gap-3 px-3 text-[13px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <span>Quick Jump &amp; Search</span>
          <kbd className="font-mono text-[11.5px]" style={{ color: "var(--text-tertiary)" }}>
            ⌘K
          </kbd>
        </button>

        <button
          onClick={props.onToggleInspector}
          className="desktop-btn h-8.5 px-2.5"
          title="Toggle Right Inspector (⌘I)"
          style={{
            background: inspectorShown ? "var(--bg-active)" : undefined,
            color: inspectorShown ? "var(--accent-fg)" : undefined,
          }}
        >
          <IconInspector className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
