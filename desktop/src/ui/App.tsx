import type { ReactNode } from "react";
import { MainPane } from "./app/MainPane";
import { useAppServices } from "./app/useAppServices";
import { useModels } from "./app/useModels";
import { useSettings } from "./app/useSettings";
import { useStartup } from "./app/useStartup";
import { useWindowPanes } from "./app/useWindowPanes";
import { CommandPalette } from "./CommandPalette";
import { KeySetupView } from "./KeySetupView";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { useCanon } from "./useCanon";
import { useReadable } from "./useViewModel";

function StartupNote(props: { children: ReactNode }) {
  return (
    <div className="flex h-screen items-center justify-center p-8 text-[14px]">
      {props.children}
    </div>
  );
}

export function App() {
  const services = useAppServices();
  const { kernel, store, model, nav } = services;
  const settingsState = useSettings(store);
  const { settings, settingsLoaded, saveSettings } = settingsState;
  const panes = useWindowPanes(nav.goTo);
  const startup = useStartup(services, settingsState.showLoadedSettings);
  const { startupError, corpusStatus } = startup;
  const models = useModels(model, settings, settingsLoaded);
  const { open } = useReadable(model.returnList.state);
  const { summary } = useReadable(model.returns.of(open));

  const canonModel =
    settingsLoaded && models.judgeReady && corpusStatus?.corpusExists ? models.judgeModel : null;
  useCanon({ model, judgeModel: canonModel, settings, filing: open });

  if (startupError) {
    return <StartupNote>Could not open the local database: {startupError}</StartupNote>;
  }
  /* No button before the returns are here: the demo user would get a second sample return. */
  if (!settingsLoaded) return <StartupNote>Opening your returns…</StartupNote>;
  if (!settings.setupDone) {
    return (
      <KeySetupView
        kernel={kernel}
        settings={settings}
        onDone={async (next) => {
          await saveSettings(next);
          models.checkKeysAgain();
        }}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      {/* Main 3-Pane Desktop Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          model={model}
          nav={nav}
          resolvedTheme={settingsState.resolvedTheme}
          onToggleTheme={() => void settingsState.toggleLightDark()}
        />
        <MainPane
          services={services}
          panes={panes}
          settingsState={settingsState}
          startup={startup}
          models={models}
        />
      </div>

      <StatusBar
        kernel={kernel}
        summary={summary}
        corpusStatus={corpusStatus}
        settings={settings}
        modelReady={models.modelReady}
        onSaveSettings={saveSettings}
        onLibrariesChanged={startup.refreshCorpusStatus}
        onOpenSettings={() => nav.show("settings")}
        onKeysChanged={models.checkKeysAgain}
      />

      <CommandPalette
        open={panes.paletteOpen}
        onClose={() => panes.setPaletteOpen(false)}
        summary={summary}
        onNavigate={nav.goTo}
        onSelectForm={nav.selectedForm.set}
      />
    </div>
  );
}
