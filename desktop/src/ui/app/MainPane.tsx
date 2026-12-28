/* Everything right of the sidebar: the toolbar, the screen, and the inspector that can close. */
import { INSPECTOR_SECTIONS } from "../../viewModels/sections";
import { HomeView } from "../HomeView";
import { InspectorPane } from "../InspectorPane";
import { SettingsView } from "../SettingsView";
import { useReadable } from "../useViewModel";
import { AppHeader } from "./AppHeader";
import { DocumentScreens } from "./DocumentScreens";
import { ReferenceScreens } from "./ReferenceScreens";
import { ReturnScreens } from "./ReturnScreens";
import type { AppServices } from "./useAppServices";
import type { Models } from "./useModels";
import type { SettingsState } from "./useSettings";
import type { Startup } from "./useStartup";
import type { WindowPanes } from "./useWindowPanes";

export function MainPane(props: {
  services: AppServices;
  panes: WindowPanes;
  settingsState: SettingsState;
  startup: Startup;
  models: Models;
}) {
  const { services, panes, startup, models } = props;
  const { model, nav } = services;
  const section = useReadable(nav.section);
  const { open, profile } = useReadable(model.returnList.state);
  const inspectorShown = panes.inspectorOpen && INSPECTOR_SECTIONS.includes(section);

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <AppHeader
        section={section}
        filing={open}
        inspectorShown={inspectorShown}
        onOpenSummary={() => nav.show("overview")}
        onOpenPalette={() => panes.setPaletteOpen(true)}
        onToggleInspector={panes.toggleInspector}
      />

      {/* Center + Right Inspector */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="min-w-0 flex-1 overflow-hidden">
          {section === "home" && <HomeView model={model} nav={nav} />}
          <ReturnScreens model={model} nav={nav} section={section} filing={open} />
          <DocumentScreens model={model} nav={nav} section={section} profile={profile} />
          <ReferenceScreens
            services={services}
            nav={nav}
            section={section}
            models={models}
            corpusStatus={startup.corpusStatus}
          />
          {section === "settings" && (
            <SettingsView
              kernel={services.kernel}
              corpusStatus={startup.corpusStatus}
              settings={props.settingsState.settings}
              onSaveSettings={props.settingsState.saveSettings}
              onLibrariesChanged={startup.refreshCorpusStatus}
              onKeysChanged={models.checkKeysAgain}
            />
          )}
        </main>

        {inspectorShown && <InspectorPane model={model} nav={nav} />}
      </div>
    </div>
  );
}
