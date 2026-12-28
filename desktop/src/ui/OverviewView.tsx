import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import type { Navigation } from "../viewModels/navigation";
import { summaryScreen } from "../viewModels/summaryScreen";
import { DeductionsComparison } from "./overview/DeductionsComparison";
import { LastYearReturn } from "./overview/LastYearReturn";
import { MoneyStrip } from "./overview/MoneyStrip";
import { DocumentsToUse, NextStep } from "./overview/NextStep";
import { RequiredAttachments } from "./overview/RequiredAttachments";
import { RequiredForms } from "./overview/RequiredForms";
import { useViewModel } from "./useViewModel";

export function OverviewView(props: { model: AppModel; nav: Navigation; filing: FilingRecord }) {
  const { model, nav, filing } = props;
  const [state, actions] = useViewModel(() => summaryScreen(model, nav, filing));
  const { summary, stillNeeded, documentsToUse } = state;

  return (
    <div className="h-full overflow-y-auto">
      <MoneyStrip summary={summary} stillNeeded={stillNeeded} />

      <div className="mx-auto max-w-[900px] p-6">
        {documentsToUse > 0 && (
          <DocumentsToUse documentsToUse={documentsToUse} onAdd={actions.addDocuments} />
        )}
        <NextStep
          summary={summary}
          openQuestions={state.openQuestions}
          stillNeeded={stillNeeded}
          onNavigate={actions.show}
        />

        <RequiredForms summary={summary} onNavigate={actions.show} onOpenForm={actions.openForm} />

        <DeductionsComparison summary={summary} onNavigate={actions.show} />

        <LastYearReturn filing={filing} summary={summary} onNavigate={actions.show} />

        {summary && summary.attachments.length > 0 && (
          <RequiredAttachments
            attachments={summary.attachments}
            onAttachRequiredDoc={actions.attach}
          />
        )}
      </div>
    </div>
  );
}
