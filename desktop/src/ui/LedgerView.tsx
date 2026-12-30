import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import { ledgerScreen } from "../viewModels/ledgerScreen";
import type { Navigation } from "../viewModels/navigation";
import { ActivityTab } from "./ledger/ActivityTab";
import { AddFactForm } from "./ledger/AddFactForm";
import { DecisionsTable } from "./ledger/DecisionsTable";
import { DocumentsTab } from "./ledger/DocumentsTab";
import { FactsTable } from "./ledger/FactsTable";
import { LedgerToolbar } from "./ledger/LedgerToolbar";
import { PriorYearTab } from "./ledger/PriorYearTab";
import { QuestionsTab } from "./ledger/QuestionsTab";
import { useViewModel } from "./useViewModel";

export function LedgerView(props: { model: AppModel; nav: Navigation; filing: FilingRecord }) {
  const { model, nav, filing } = props;
  const [state, actions] = useViewModel(() => ledgerScreen(model, nav, filing));
  const { tab, newFact, activity } = state;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <LedgerToolbar state={state} actions={actions} />

      {newFact && tab === "facts" && (
        <AddFactForm fact={newFact} onWrite={actions.writeNewFact} onSave={actions.saveNewFact} />
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {tab === "facts" && <FactsTable facts={state.facts} onDelete={actions.deleteFact} />}
        {tab === "decisions" && (
          <DecisionsTable
            decisions={state.decisions}
            selectedDecisionId={state.selectedDecisionId}
            onSelectDecision={actions.selectDecision}
          />
        )}
        {tab === "priorYear" && <PriorYearTab state={state} actions={actions} />}
        {tab === "questions" && <QuestionsTab state={state} actions={actions} />}
        {tab === "documents" && <DocumentsTab state={state} actions={actions} />}
        {tab === "activity" && activity && <ActivityTab activity={activity} />}
      </div>
    </div>
  );
}
