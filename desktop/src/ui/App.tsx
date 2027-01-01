import { useEffect, type ReactNode } from "react";
import { theApp } from "../createApp";
import { appFrame } from "../viewModels/appFrame";
import { MainPane } from "./app/MainPane";
import { useShortcuts } from "./app/useShortcuts";
import { useTheme } from "./app/useTheme";
import { CommandPalette } from "./CommandPalette";
import { KeySetupView } from "./KeySetupView";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { useViewModel } from "./useViewModel";

function StartupNote(props: { children: ReactNode }) {
  return (
    <div className="flex h-screen items-center justify-center p-8 text-[14px]">
      {props.children}
    </div>
  );
}

export function App() {
  const { model, nav, start } = theApp();
  const [frame, actions] = useViewModel(() => appFrame(model, nav, start));
  const { resolvedTheme, toggleTheme } = useTheme(model);
  useShortcuts(actions);
  useEffect(() => actions.start(), [actions]);

  if (frame.phase === "failed")
    return <StartupNote>Could not open the local database: {frame.problem}</StartupNote>;
  /* No button before the returns are here: the demo user would get a second sample return. */
  if (frame.phase === "opening") return <StartupNote>Opening your returns…</StartupNote>;
  if (frame.phase === "setup") return <KeySetupView model={model} />;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          model={model}
          nav={nav}
          resolvedTheme={resolvedTheme}
          onToggleTheme={toggleTheme}
        />
        <MainPane model={model} nav={nav} frame={frame} actions={actions} />
      </div>
      <StatusBar model={model} nav={nav} />
      {frame.quickJumpOpen && <CommandPalette model={model} nav={nav} />}
    </div>
  );
}
