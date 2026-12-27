/* The screens of the open return: its summary, both conversations, its forms and its ledger. */
import type { FilingRecord } from "../../core/filingStore";
import { ChatWorkspace } from "../ChatWorkspace";
import { FormsView } from "../FormsView";
import { LedgerView } from "../LedgerView";
import { OverviewView } from "../OverviewView";
import type { AppServices } from "./useAppServices";
import type { Navigation } from "./useNavigation";
import type { OpenReturn } from "./useOpenReturn";

export function ReturnScreens(props: {
  services: AppServices;
  nav: Navigation;
  filing: FilingRecord | null;
  openReturn: OpenReturn;
  documentsToUse: number;
}) {
  const { nav, filing, openReturn } = props;
  const { kernel, store, model } = props.services;
  const { section, setSection } = nav;
  const { summary, openQuestions, requestedActions } = openReturn;
  const attachRequiredDoc = (key: string, file: File) =>
    void openReturn.attachRequiredDoc(key, file);
  const chatProps = {
    model,
    onOpenSettings: () => setSection("settings"),
    onOpenReturn: () => setSection("chat"),
  };

  return (
    <>
      {section === "overview" && (
        <OverviewView
          filing={filing}
          summary={summary}
          openQuestions={openQuestions}
          documentsToUse={props.documentsToUse}
          onAttachRequiredDoc={attachRequiredDoc}
          onNavigate={setSection}
          onSelectForm={nav.setSelectedFormId}
        />
      )}
      {section === "chat" && filing && (
        <ChatWorkspace
          key={`${filing.id}::return`}
          filing={filing}
          conversation="return"
          {...chatProps}
        />
      )}
      {section === "deductions" && filing && (
        <ChatWorkspace
          key={`${filing.id}::deductions`}
          filing={filing}
          conversation="deductions"
          {...chatProps}
        />
      )}
      {section === "forms" && filing && (
        <FormsView key={filing.id} model={model} filing={filing} selectedForm={nav.selectedForm} />
      )}
      {section === "ledger" && (
        <LedgerView
          tab={nav.ledgerTab}
          onTab={nav.setLedgerTab}
          kernel={kernel}
          store={store}
          filing={filing}
          summary={summary}
          facts={openReturn.facts}
          decisions={openReturn.decisions}
          openQuestions={openQuestions}
          requestedActions={requestedActions}
          documents={openReturn.documents}
          inputsChangedAt={openReturn.changedAt}
          onOpenDocuments={() => setSection("documents")}
          onAttachRequiredDoc={attachRequiredDoc}
          selectedDecisionId={nav.selectedDecisionId}
          onSelectDecision={nav.setSelectedDecisionId}
          onMutated={async () => {
            await openReturn.refresh(filing);
          }}
        />
      )}
    </>
  );
}
