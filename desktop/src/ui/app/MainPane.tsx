/* Everything right of the sidebar: the toolbar, the screen, and the inspector that can close. */
import { InspectorPane } from "../InspectorPane";
import { SettingsView } from "../SettingsView";
import { AppHeader } from "./AppHeader";
import { DocumentScreens } from "./DocumentScreens";
import { HomeScreen } from "./HomeScreen";
import { ReferenceScreens } from "./ReferenceScreens";
import type { ReturnActions } from "./returnActions";
import { ReturnScreens } from "./ReturnScreens";
import { INSPECTOR_SECTIONS } from "./sections";
import type { AppServices } from "./useAppServices";
import type { Models } from "./useModels";
import type { Navigation } from "./useNavigation";
import type { OpenReturn } from "./useOpenReturn";
import { usePlan } from "./usePlan";
import type { ReturnCards } from "./useReturnCards";
import type { Returns } from "./useReturns";
import type { SettingsState } from "./useSettings";
import type { ShelfSummary } from "./useShelfSummary";
import type { Startup } from "./useStartup";
import type { WindowPanes } from "./useWindowPanes";

export function MainPane(props: {
  services: AppServices;
  nav: Navigation;
  panes: WindowPanes;
  settingsState: SettingsState;
  startup: Startup;
  models: Models;
  /** Canon has a judge model and the reference library. */
  canonReady: boolean;
  returns: Returns;
  actions: ReturnActions;
  openReturn: OpenReturn;
  returnCards: ReturnCards;
  shelfSummary: ShelfSummary;
  onShelfChanged: () => void;
}) {
  const { services, nav, panes, startup, models, canonReady, returns, openReturn } = props;
  const { section, setSection } = nav;
  const { activeFiling } = returns;
  const plan = usePlan(services.model, activeFiling, section);
  const inspectorShown = panes.inspectorOpen && INSPECTOR_SECTIONS.includes(section);

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <AppHeader
        section={section}
        filing={activeFiling}
        inspectorShown={inspectorShown}
        onOpenSummary={() => setSection("overview")}
        onOpenPalette={() => panes.setPaletteOpen(true)}
        onToggleInspector={panes.toggleInspector}
      />

      {/* Center + Right Inspector */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="min-w-0 flex-1 overflow-hidden">
          {section === "home" && (
            <HomeScreen
              returns={returns}
              actions={props.actions}
              returnCards={props.returnCards}
              shelfSummary={props.shelfSummary}
              firstName={openReturn.firstName}
              modelReady={models.modelReady}
              onNavigate={setSection}
            />
          )}
          <ReturnScreens
            services={services}
            nav={nav}
            filing={activeFiling}
            openReturn={openReturn}
            documentsToUse={props.shelfSummary.documentsToUse}
          />
          <DocumentScreens
            services={services}
            nav={nav}
            returns={returns}
            openReturn={openReturn}
            models={models}
            onShelfChanged={props.onShelfChanged}
          />
          <ReferenceScreens
            services={services}
            nav={nav}
            models={models}
            corpusStatus={startup.corpusStatus}
            canonReady={canonReady}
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

        {inspectorShown && (
          <InspectorPane
            section={section}
            store={services.store}
            filing={activeFiling}
            summary={openReturn.summary}
            plan={plan}
            openQuestions={openReturn.openQuestions}
            decisions={openReturn.decisions}
            selectedDecisionId={nav.selectedDecisionId}
            selectedFormId={nav.selectedFormId}
            canonReady={canonReady}
            onOpenLaw={(blockId) => nav.law.openFrom("ledger", blockId)}
            onMutated={async () => {
              await openReturn.refresh(activeFiling);
            }}
          />
        )}
      </div>
    </div>
  );
}
