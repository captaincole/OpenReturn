import { useState, type ReactNode } from "react";
import { MainPane } from "./app/MainPane";
import { returnActions } from "./app/returnActions";
import { useAppServices } from "./app/useAppServices";
import { useModels } from "./app/useModels";
import { useNavigation } from "./app/useNavigation";
import { useOpenReturn } from "./app/useOpenReturn";
import { useReturnCards } from "./app/useReturnCards";
import { useReturns } from "./app/useReturns";
import { useSettings } from "./app/useSettings";
import { useShelfSummary } from "./app/useShelfSummary";
import { useStartup } from "./app/useStartup";
import { useWindowPanes } from "./app/useWindowPanes";
import { CommandPalette } from "./CommandPalette";
import { KeySetupView } from "./KeySetupView";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { useCanon } from "./useCanon";

export type { NavSection } from "./app/sections";

function StartupNote(props: { children: ReactNode }) {
  return (
    <div className="flex h-screen items-center justify-center p-8 text-[14px]">
      {props.children}
    </div>
  );
}

export function App() {
  const services = useAppServices();
  const { kernel, store } = services;
  const nav = useNavigation();
  const { section, setSection } = nav;
  const settingsState = useSettings(store);
  const { settings, settingsLoaded, saveSettings } = settingsState;
  const panes = useWindowPanes(nav.goTo);
  const returns = useReturns();
  const { activeFiling, demoMode, shelfProfile } = returns;
  const startup = useStartup(services, settingsState.showLoadedSettings, returns.showLoadedReturns);
  const { startupError, corpusStatus } = startup;
  const models = useModels(kernel, settings);

  const [shelfVersion, setShelfVersion] = useState(0);
  const returnCards = useReturnCards(services, section, returns.filings, shelfVersion);
  const openReturn = useOpenReturn(services, activeFiling);
  const shelfSummary = useShelfSummary(services.shelf, shelfProfile, activeFiling, shelfVersion);

  const canonModel =
    settingsLoaded && models.judgeReady && corpusStatus?.corpusExists ? models.judgeModel : null;
  useCanon({
    kernel,
    judgeModel: canonModel,
    settings,
    filing: activeFiling,
    decisions: openReturn.decisions,
    refresh: openReturn.refreshActive,
  });
  const actions = returnActions({ store, returns, section, setSection });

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
          section={section}
          filings={returns.profileFilings}
          activeFiling={activeFiling}
          demoMode={demoMode}
          userName={demoMode ? "Alex Morales" : (openReturn.firstName ?? "You")}
          onSwitchUser={(toDemo) => void actions.switchUser(toDemo)}
          resolvedTheme={settingsState.resolvedTheme}
          onNavigate={nav.goTo}
          onSelectFiling={actions.selectFiling}
          onCreateBlank={() => void actions.createBlank()}
          onRenameFiling={actions.renameFiling}
          onDeleteFiling={actions.deleteFiling}
          onToggleTheme={() => void settingsState.toggleLightDark()}
        />
        <MainPane
          services={services}
          nav={nav}
          panes={panes}
          settingsState={settingsState}
          startup={startup}
          models={models}
          canonReady={canonModel !== null}
          returns={returns}
          actions={actions}
          openReturn={openReturn}
          returnCards={returnCards}
          shelfSummary={shelfSummary}
          onShelfChanged={() => setShelfVersion((previous) => previous + 1)}
        />
      </div>

      <StatusBar
        kernel={kernel}
        summary={openReturn.summary}
        corpusStatus={corpusStatus}
        settings={settings}
        modelReady={models.modelReady}
        onSaveSettings={saveSettings}
        onLibrariesChanged={startup.refreshCorpusStatus}
        onOpenSettings={() => setSection("settings")}
        onKeysChanged={models.checkKeysAgain}
      />

      <CommandPalette
        open={panes.paletteOpen}
        onClose={() => panes.setPaletteOpen(false)}
        summary={openReturn.summary}
        onNavigate={nav.goTo}
        onSelectForm={nav.setSelectedFormId}
      />
    </div>
  );
}
