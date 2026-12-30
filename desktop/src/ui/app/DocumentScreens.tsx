/* The two screens that read a person's files: the shelf of documents, and Analyze a Return. */
import type { ShelfProfile } from "../../core/documentShelf";
import type { AppModel } from "../../core/state/appModel";
import type { Navigation } from "../../viewModels/navigation";
import type { NavSection } from "../../viewModels/sections";
import { AnalyzeView } from "../AnalyzeView";
import { DocumentsView } from "../DocumentsView";

export function DocumentScreens(props: {
  model: AppModel;
  nav: Navigation;
  section: NavSection;
  /** The user in view: each screen opens again for another one. */
  profile: ShelfProfile;
}) {
  const { model, nav, section, profile } = props;
  const openSettings = () => nav.show("settings");

  return (
    <>
      {section === "documents" && (
        <DocumentsView
          key={profile}
          model={model}
          profile={profile}
          onOpenSettings={openSettings}
        />
      )}
      {section === "analyze" && (
        <AnalyzeView
          key={profile}
          model={model}
          ownProfile={profile}
          onOpenSettings={openSettings}
        />
      )}
    </>
  );
}
