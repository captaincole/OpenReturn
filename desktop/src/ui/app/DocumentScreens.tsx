/* The two screens that read a person's files: the shelf of documents, and Analyze a Return. */
import { AnalyzeView } from "../AnalyzeView";
import { DocumentsView } from "../DocumentsView";
import type { AppServices } from "./useAppServices";
import type { Models } from "./useModels";
import type { Navigation } from "./useNavigation";
import type { OpenReturn } from "./useOpenReturn";
import type { Returns } from "./useReturns";

export function DocumentScreens(props: {
  services: AppServices;
  nav: Navigation;
  returns: Returns;
  openReturn: OpenReturn;
  models: Models;
  onShelfChanged: () => void;
}) {
  const { returns, openReturn, models, onShelfChanged } = props;
  const { kernel, store, shelf } = props.services;
  const { section, setSection } = props.nav;
  const { activeFiling, shelfProfile } = returns;

  return (
    <>
      {section === "documents" && (
        <DocumentsView
          kernel={kernel}
          shelf={shelf}
          store={store}
          profile={shelfProfile}
          filings={returns.profileFilings}
          model={models.cadeModel}
          modelReady={models.modelReady}
          onOpenSettings={() => setSection("settings")}
          onChanged={(filingId) => {
            onShelfChanged();
            /* No return named: a document was removed or read again, and its facts left every return. */
            if (activeFiling && (!filingId || filingId === activeFiling.id))
              void openReturn.refresh(activeFiling);
          }}
        />
      )}
      {section === "analyze" && (
        <AnalyzeView
          kernel={kernel}
          shelf={shelf}
          model={models.cadeModel}
          modelReady={models.modelReady}
          ownProfile={shelfProfile}
          onOpenSettings={() => setSection("settings")}
          onMovedToOwn={onShelfChanged}
        />
      )}
    </>
  );
}
