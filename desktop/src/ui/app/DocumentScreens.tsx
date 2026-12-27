/* The two screens that read a person's files: the shelf of documents, and Analyze a Return. */
import type { ShelfProfile } from "../../core/documentShelf";
import type { AppModel } from "../../core/state/appModel";
import { AnalyzeView } from "../AnalyzeView";
import { DocumentsView } from "../DocumentsView";
import type { Navigation } from "./useNavigation";

export function DocumentScreens(props: {
  model: AppModel;
  nav: Navigation;
  /** The user in view: each screen opens again for another one. */
  profile: ShelfProfile;
}) {
  const { model, profile } = props;
  const { section, setSection } = props.nav;
  const openSettings = () => setSection("settings");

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
