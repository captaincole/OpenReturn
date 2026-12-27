/* The Summary of a return: its numbers, its next step, and what it still needs. */
import { attachFile } from "../core/cadeActions";
import { readingsToUse } from "../core/documentShelf";
import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import { derived } from "../core/state/readable";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { Navigation } from "./navigation";
import type { NavSection } from "./sections";
import type { ViewModel } from "./viewModel";

export interface SummaryScreenState {
  /** Null until the engine computed the return. */
  summary: EngineEvaluationSummary | null;
  /** How many answers the return still needs. */
  stillNeeded: number;
  openQuestions: number;
  /** The readings of the person's documents that this return has not taken. */
  documentsToUse: number;
}

export interface SummaryScreenActions {
  show(section: NavSection): void;
  openForm(formId: string): void;
  attach(attachmentKey: string, file: File): void;
}

export function summaryScreen(
  { returns, shelves, store }: AppModel,
  nav: Navigation,
  filing: FilingRecord,
): ViewModel<SummaryScreenState, SummaryScreenActions> {
  const state = derived(
    [returns.of(filing), shelves.of(filing.demo ? "demo" : "you")],
    ({ summary, openQuestions }, { readings, usesByFiling }): SummaryScreenState => ({
      summary,
      stillNeeded: summary ? summary.pendingFactCount + summary.pendingDecisionCount : 0,
      openQuestions: openQuestions.filter((question) => question.status === "open").length,
      documentsToUse: readingsToUse(readings, usesByFiling[filing.id] ?? [], filing.taxYear).length,
    }),
  );
  return {
    state,
    actions: {
      show: nav.show,
      openForm(formId) {
        nav.selectedForm.set(formId);
        nav.show("forms");
      },
      attach: (attachmentKey, file) => void attachFile(store, filing, attachmentKey, file),
    },
  };
}
