import type { FilingRecord, OpenQuestionRecord } from "../core/filingStore";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { NavSection } from "./App";
import { DeductionsComparison } from "./overview/DeductionsComparison";
import { LastYearReturn } from "./overview/LastYearReturn";
import { MoneyStrip } from "./overview/MoneyStrip";
import { DocumentsToUse, NextStep } from "./overview/NextStep";
import { RequiredAttachments } from "./overview/RequiredAttachments";
import { RequiredForms } from "./overview/RequiredForms";

export function OverviewView(props: {
  filing: FilingRecord | null;
  summary: EngineEvaluationSummary | null;
  openQuestions: OpenQuestionRecord[];
  /** Readings on the document shelf for this tax year that this return has not taken. */
  documentsToUse: number;
  onAttachRequiredDoc: (attachmentKey: string, file: File) => void;
  onNavigate: (section: NavSection) => void;
  onSelectForm: (formId: string) => void;
}) {
  const { filing, summary, openQuestions, onAttachRequiredDoc, onNavigate, onSelectForm } = props;

  if (!filing) {
    return (
      <div
        className="flex h-full items-center justify-center p-12 text-[15px]"
        style={{ color: "var(--text-secondary)" }}
      >
        No return is open. Start one from Home.
      </div>
    );
  }

  const stillNeeded = summary ? summary.pendingFactCount + summary.pendingDecisionCount : 0;

  return (
    <div className="h-full overflow-y-auto">
      <MoneyStrip summary={summary} stillNeeded={stillNeeded} />

      <div className="mx-auto max-w-[900px] p-6">
        <div>
          {props.documentsToUse > 0 && (
            <DocumentsToUse documentsToUse={props.documentsToUse} onNavigate={onNavigate} />
          )}
          <NextStep
            summary={summary}
            openQuestions={openQuestions}
            stillNeeded={stillNeeded}
            onNavigate={onNavigate}
          />

          <RequiredForms summary={summary} onNavigate={onNavigate} onSelectForm={onSelectForm} />

          <DeductionsComparison summary={summary} onNavigate={onNavigate} />

          <LastYearReturn filing={filing} summary={summary} onNavigate={onNavigate} />

          {summary && summary.attachments.length > 0 && (
            <RequiredAttachments
              attachments={summary.attachments}
              onAttachRequiredDoc={onAttachRequiredDoc}
            />
          )}
        </div>
      </div>
    </div>
  );
}
