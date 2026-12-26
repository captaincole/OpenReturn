import { useState } from "react";
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import type {
  FilingRecord,
  FilingStore,
  OpenQuestionRecord,
  RequestedActionRecord,
  StoredDecisionRow,
  UserDocumentRecord,
} from "../core/filingStore";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import { ActivityTab } from "./ActivityTab";
import { AddFactForm } from "./ledger/AddFactForm";
import { DecisionsTable } from "./ledger/DecisionsTable";
import { DocumentsTab } from "./ledger/DocumentsTab";
import { FactsTable } from "./ledger/FactsTable";
import { LedgerToolbar, ledgerTabLabels } from "./ledger/LedgerToolbar";
import { PriorYearTab } from "./ledger/PriorYearTab";
import { QuestionsTab } from "./ledger/QuestionsTab";
import { useNewFact } from "./ledger/useNewFact";

export type LedgerTab =
  "facts" | "decisions" | "priorYear" | "questions" | "documents" | "activity";

export interface LedgerViewProps {
  /** The open tab: the app keeps it, so Back from a law section returns to it. */
  tab: LedgerTab;
  onTab: (tab: LedgerTab) => void;
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord | null;
  summary: EngineEvaluationSummary | null;
  facts: TaxFactRow[];
  decisions: StoredDecisionRow[];
  openQuestions: OpenQuestionRecord[];
  requestedActions: RequestedActionRecord[];
  documents: UserDocumentRecord[];
  /** The last change of an answer: a PDF filled before it is out of date. */
  inputsChangedAt: string | null;
  /** Last year's return is added in Documents. */
  onOpenDocuments: () => void;
  onAttachRequiredDoc: (attachmentKey: string, file: File) => void;
  selectedDecisionId: string | null;
  onSelectDecision: (id: string | null) => void;
  onMutated: () => Promise<void>;
}

export function LedgerView(props: LedgerViewProps) {
  const {
    tab,
    onTab,
    kernel,
    store,
    filing,
    summary,
    facts,
    decisions,
    openQuestions,
    requestedActions,
    documents,
    inputsChangedAt,
    onOpenDocuments,
    onAttachRequiredDoc,
    selectedDecisionId,
    onSelectDecision,
    onMutated,
  } = props;

  const [filter, setFilter] = useState("");
  const newFact = useNewFact(store, filing, onMutated);

  if (!filing) {
    return (
      <div
        className="flex h-full items-center justify-center text-[15px]"
        style={{ color: "var(--text-tertiary)" }}
      >
        Create or select a filing to inspect its ledger.
      </div>
    );
  }

  const needle = filter.trim().toLowerCase();

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <LedgerToolbar
        tab={tab}
        tabLabels={ledgerTabLabels(props)}
        onTab={onTab}
        filter={filter}
        onFilter={setFilter}
        onToggleAddFact={() => newFact.setAddingFact((previous) => !previous)}
      />

      {newFact.addingFact && tab === "facts" && <AddFactForm newFact={newFact} />}

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {tab === "facts" && (
          <FactsTable store={store} facts={facts} needle={needle} onMutated={onMutated} />
        )}

        {tab === "decisions" && (
          <DecisionsTable
            decisions={decisions}
            needle={needle}
            selectedDecisionId={selectedDecisionId}
            onSelectDecision={onSelectDecision}
          />
        )}

        {tab === "priorYear" && (
          <PriorYearTab
            filing={filing}
            summary={summary}
            onOpenDocuments={onOpenDocuments}
            onMutated={onMutated}
          />
        )}

        {tab === "questions" && (
          <QuestionsTab
            store={store}
            openQuestions={openQuestions}
            requestedActions={requestedActions}
            onMutated={onMutated}
          />
        )}

        {tab === "activity" && <ActivityTab kernel={kernel} filingId={filing.id} filter={needle} />}

        {tab === "documents" && (
          <DocumentsTab
            kernel={kernel}
            summary={summary}
            documents={documents}
            inputsChangedAt={inputsChangedAt}
            onAttachRequiredDoc={onAttachRequiredDoc}
          />
        )}
      </div>
    </div>
  );
}
