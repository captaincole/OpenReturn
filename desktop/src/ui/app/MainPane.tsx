/* Everything right of the sidebar: the toolbar, the screen, and the inspector that can close. */
import type { AppModel } from "../../core/state/appModel";
import type { AppFrameActions, AppFrameState } from "../../viewModels/appFrame";
import type { Navigation } from "../../viewModels/navigation";
import { HomeView } from "../HomeView";
import { InspectorPane } from "../InspectorPane";
import { SettingsView } from "../SettingsView";
import { AppHeader } from "./AppHeader";
import { DocumentScreens } from "./DocumentScreens";
import { ReferenceScreens } from "./ReferenceScreens";
import { ReturnScreens } from "./ReturnScreens";

export function MainPane(props: {
  model: AppModel;
  nav: Navigation;
  frame: AppFrameState;
  actions: AppFrameActions;
}) {
  const { model, nav, frame, actions } = props;
  const { section, filing, inspectorShown } = frame;

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <AppHeader
        section={section}
        filing={filing}
        inspectorShown={inspectorShown}
        onOpenSummary={actions.openSummary}
        onOpenPalette={actions.toggleQuickJump}
        onToggleInspector={actions.toggleInspector}
      />

      {/* Center + Right Inspector */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="min-w-0 flex-1 overflow-hidden">
          {section === "home" && <HomeView model={model} nav={nav} />}
          <ReturnScreens model={model} nav={nav} section={section} filing={filing} />
          <DocumentScreens model={model} nav={nav} section={section} profile={frame.profile} />
          <ReferenceScreens model={model} nav={nav} section={section} />
          {section === "settings" && <SettingsView model={model} />}
        </main>

        {inspectorShown && <InspectorPane model={model} nav={nav} />}
      </div>
    </div>
  );
}
