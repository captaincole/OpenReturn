/*
 * The left sidebar. The top group is the app (home, the tax code, the library).
 * The box below it is one return: its name, then the places that belong to it,
 * so Cade and the deductions conversation read as parts of that return.
 */
import { useState } from "react";
import type { FilingRecord } from "../core/filingStore";
import type { NavSection } from "./App";
import {
  IconAnalyze,
  IconAsk,
  IconChat,
  IconDocuments,
  IconEvals,
  IconForms,
  IconLedger,
  IconLibrary,
  IconMoon,
  IconOverview,
  IconScale,
  IconSettings,
  IconSun,
} from "./Icons";
import { ReturnButtons } from "./ReturnButtons";

type Icon = (props: { className?: string }) => React.JSX.Element;
type NavEntry = readonly [NavSection, string, Icon, string];

export const APP_NAV: NavEntry[] = [
  ["home", "Home", IconOverview, "⌘1"],
  ["documents", "Documents", IconDocuments, "⌘9"],
  ["analyze", "Analyze a Return", IconAnalyze, "⌘0"],
  ["ask", "Ask the Tax Code", IconAsk, "⌘7"],
  ["library", "Reference Library", IconLibrary, "⌘8"],
  /* The documents of the evals are in the repository, so a build has none. */
  ...(import.meta.env.DEV ? ([["evals", "Evals", IconEvals, ""]] satisfies NavEntry[]) : []),
];

export const RETURN_NAV: NavEntry[] = [
  ["overview", "Summary", IconOverview, "⌘2"],
  ["chat", "Talk to Cade", IconChat, "⌘3"],
  ["deductions", "Deductions", IconScale, "⌘4"],
  ["forms", "Forms & PDFs", IconForms, "⌘5"],
  ["ledger", "Ledger", IconLedger, "⌘6"],
];

function NavButton(props: {
  entry: NavEntry;
  active: boolean;
  nested?: boolean;
  /** The keys reach the open return only, so another return's screens show none. */
  hideShortcut?: boolean;
  onClick: () => void;
}) {
  const [, label, Icon, shortcut] = props.entry;
  return (
    <button
      onClick={props.onClick}
      className={`mb-0.5 flex w-full items-center justify-between rounded-lg py-2 pr-2.5 text-[14px] font-medium transition-colors hover:bg-[var(--bg-hover)] ${props.nested ? "pl-7" : "pl-2.5"}`}
      style={{
        background: props.active ? "var(--bg-active)" : undefined,
        color: props.active ? "var(--accent-fg)" : "var(--text-primary)",
      }}
    >
      <span className="flex items-center gap-2.5">
        <Icon className="h-[17px] w-[17px] opacity-85" />
        <span>{label}</span>
      </span>
      <span className="font-mono text-[11px]" style={{ color: "var(--text-tertiary)" }}>
        {props.hideShortcut ? null : shortcut}
      </span>
    </button>
  );
}

/** One return: the arrow shows or hides its screens, and the name opens it. */
function ReturnEntry(props: {
  filing: FilingRecord;
  /** The section on the screen when this return is the open one, else null. */
  section: NavSection | null;
  expanded: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onNavigate: (section: NavSection) => void;
  onRename: (title: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const { filing, section, expanded } = props;
  /* With its screens hidden, the row itself shows that one of them is on the screen. */
  const holdsScreen = !expanded && RETURN_NAV.some(([id]) => id === section);
  return (
    <div>
      <div
        className="mb-0.5 flex items-center rounded-lg pr-1 pl-1 hover:bg-[var(--bg-hover)]"
        style={{ background: holdsScreen ? "var(--bg-active)" : undefined }}
      >
        <button
          onClick={props.onToggle}
          aria-expanded={expanded}
          aria-label={`Screens of ${filing.title}`}
          title={expanded ? "Hide its screens" : "Show its screens"}
          className="flex h-7 w-6 shrink-0 items-center justify-center rounded-md hover:bg-[var(--bg-active)]"
        >
          <span
            className="text-[10px]"
            style={{
              color: "var(--text-tertiary)",
              transform: expanded ? "rotate(90deg)" : undefined,
            }}
          >
            ▶
          </span>
        </button>
        <button
          onClick={props.onOpen}
          className="min-w-0 flex-1 truncate py-2 pr-2 pl-1 text-left text-[14px] font-semibold"
          style={{ color: section ? "var(--text-primary)" : "var(--text-secondary)" }}
        >
          {filing.title}
        </button>
        <ReturnButtons filing={filing} onRename={props.onRename} onDelete={props.onDelete} />
      </div>
      {expanded &&
        RETURN_NAV.map((entry) => (
          <NavButton
            key={entry[0]}
            entry={entry}
            nested
            hideShortcut={!section}
            active={section === entry[0]}
            onClick={() => props.onNavigate(entry[0])}
          />
        ))}
    </div>
  );
}

function toggled(ids: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  return next;
}

export function Sidebar(props: {
  section: NavSection;
  filings: FilingRecord[];
  activeFiling: FilingRecord | null;
  demoMode: boolean;
  userName: string;
  onSwitchUser: (toDemo: boolean) => void;
  resolvedTheme: "light" | "dark";
  onNavigate: (section: NavSection) => void;
  onSelectFiling: (filingId: string) => void;
  onCreateBlank: () => void;
  onRenameFiling: (filing: FilingRecord, title: string) => Promise<void>;
  onDeleteFiling: (filing: FilingRecord) => Promise<void>;
  onToggleTheme: () => void;
}) {
  const { section, filings, activeFiling, demoMode, userName, resolvedTheme, onNavigate } = props;
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  /* A return that opens shows its screens. After that only its own arrow hides them. */
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [lastOpenId, setLastOpenId] = useState<string | null>(null);
  const openId = activeFiling?.id ?? null;
  if (openId !== lastOpenId) {
    setLastOpenId(openId);
    if (openId) setExpanded(new Set(expanded).add(openId));
  }
  const initials = userName
    .split(" ")
    .map((word) => word[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const pickUser = (toDemo: boolean) => {
    setUserMenuOpen(false);
    if (toDemo !== demoMode) props.onSwitchUser(toDemo);
  };

  return (
    <aside
      className="desktop-chrome flex w-64 shrink-0 flex-col border-r"
      style={{ background: "var(--bg-sidebar)" }}
    >
      <div data-tauri-drag-region className="flex items-center gap-2 px-4 pt-4 pb-2">
        <span
          className="inline-block h-2.5 w-2.5 rounded-full"
          style={{ background: "var(--accent)" }}
        />
        <span className="text-[15px] font-semibold tracking-tight">OpenReturn</span>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-2">
        <div>
          {APP_NAV.map((entry) => (
            <NavButton
              key={entry[0]}
              entry={entry}
              active={section === entry[0]}
              onClick={() => onNavigate(entry[0])}
            />
          ))}
        </div>

        <div>
          <div
            className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Returns
          </div>
          {filings.map((filing) => (
            <ReturnEntry
              key={filing.id}
              filing={filing}
              section={filing.id === activeFiling?.id ? section : null}
              expanded={expanded.has(filing.id)}
              onToggle={() => setExpanded((prev) => toggled(prev, filing.id))}
              onOpen={() => {
                setExpanded((prev) => new Set(prev).add(filing.id));
                props.onSelectFiling(filing.id);
              }}
              onNavigate={(next) => {
                props.onSelectFiling(filing.id);
                onNavigate(next);
              }}
              onRename={(title) => props.onRenameFiling(filing, title)}
              onDelete={() => props.onDeleteFiling(filing)}
            />
          ))}
          {filings.length === 0 && (
            <div className="px-2.5 py-2 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
              No return yet.
            </div>
          )}
          {!demoMode && (
            <button
              onClick={props.onCreateBlank}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13.5px] font-medium hover:bg-[var(--bg-hover)]"
              style={{ color: "var(--text-secondary)" }}
            >
              <span className="inline-block w-3 text-center">+</span>
              New 2025 return
            </button>
          )}
        </div>
      </nav>

      <div className="relative flex items-center gap-1.5 border-t p-2.5">
        {userMenuOpen && (
          <div
            className="absolute right-2.5 bottom-full left-2.5 z-30 mb-1 rounded-xl border p-1.5 shadow-2xl"
            style={{ background: "var(--bg-panel)", borderColor: "var(--border-strong)" }}
          >
            {(
              [
                [false, "You", "Your own returns"],
                [true, "Alex Morales", "Demo user: a made-up taxpayer"],
              ] as const
            ).map(([toDemo, name, about]) => (
              <button
                key={name}
                onClick={() => pickUser(toDemo)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-hover)]"
              >
                <span>
                  <span className="block text-[14px] font-medium">{name}</span>
                  <span className="block text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                    {about}
                  </span>
                </span>
                {toDemo === demoMode && <span style={{ color: "var(--accent-fg)" }}>✓</span>}
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => setUserMenuOpen((open) => !open)}
          title="Switch user"
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-[var(--bg-hover)]"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold"
            style={
              demoMode
                ? { background: "var(--warning-bg)", color: "var(--warning-fg)" }
                : { background: "var(--accent)", color: "var(--accent-text)" }
            }
          >
            {initials}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-medium">{userName}</span>
            <span className="block text-[11.5px]" style={{ color: "var(--text-tertiary)" }}>
              {demoMode ? "Demo user" : "This computer"}
            </span>
          </span>
        </button>
        <button
          onClick={() => onNavigate("settings")}
          title="Settings (⌘,)"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border hover:bg-[var(--bg-hover)]"
          style={{
            borderColor: "var(--border-hairline)",
            background: section === "settings" ? "var(--bg-active)" : undefined,
            color: section === "settings" ? "var(--accent-fg)" : "var(--text-secondary)",
          }}
        >
          <IconSettings className="h-[17px] w-[17px]" />
        </button>
        <button
          onClick={props.onToggleTheme}
          title={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border hover:bg-[var(--bg-hover)]"
          style={{ borderColor: "var(--border-hairline)", color: "var(--text-secondary)" }}
        >
          {resolvedTheme === "dark" ? (
            <IconSun className="h-[17px] w-[17px]" />
          ) : (
            <IconMoon className="h-[17px] w-[17px]" />
          )}
        </button>
      </div>
    </aside>
  );
}
