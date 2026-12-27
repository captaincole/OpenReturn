/* The foot of the sidebar: who is using the app, the settings, and light or dark mode. */
import { useState } from "react";
import type { NavSection } from "../viewModels/sections";
import { IconMoon, IconSettings, IconSun } from "./Icons";

function UserMenu(props: { demoMode: boolean; onPick: (toDemo: boolean) => void }) {
  return (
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
          onClick={() => props.onPick(toDemo)}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-hover)]"
        >
          <span>
            <span className="block text-[14px] font-medium">{name}</span>
            <span className="block text-[12px]" style={{ color: "var(--text-tertiary)" }}>
              {about}
            </span>
          </span>
          {toDemo === props.demoMode && <span style={{ color: "var(--accent-fg)" }}>✓</span>}
        </button>
      ))}
    </div>
  );
}

function UserButton(props: { userName: string; demoMode: boolean; onClick: () => void }) {
  const { userName, demoMode } = props;
  const initials = userName
    .split(" ")
    .map((word) => word[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <button
      onClick={props.onClick}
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
  );
}

export function SidebarFooter(props: {
  section: NavSection;
  demoMode: boolean;
  userName: string;
  onSwitchUser: (toDemo: boolean) => void;
  resolvedTheme: "light" | "dark";
  onNavigate: (section: NavSection) => void;
  onToggleTheme: () => void;
}) {
  const { section, demoMode, userName, resolvedTheme, onNavigate } = props;
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const pickUser = (toDemo: boolean) => {
    setUserMenuOpen(false);
    if (toDemo !== demoMode) props.onSwitchUser(toDemo);
  };

  return (
    <div className="relative flex items-center gap-1.5 border-t p-2.5">
      {userMenuOpen && <UserMenu demoMode={demoMode} onPick={pickUser} />}
      <UserButton
        userName={userName}
        demoMode={demoMode}
        onClick={() => setUserMenuOpen((open) => !open)}
      />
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
  );
}
