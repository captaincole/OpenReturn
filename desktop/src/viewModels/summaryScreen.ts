/* The Summary of a return: its numbers, its next step, and what it still needs. */
import { attachFile } from "../core/cadeActions";
import { readingsToUse } from "../core/documentShelf";
import type { FilingRecord } from "../core/filingStore";
import { connectedModel, type AppModel } from "../core/state/appModel";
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
  /** Asks Cade to add the waiting documents, in this return's conversation. */
  addDocuments(): void;
  attach(attachmentKey: string, file: File): void;
}

const ADD_DOCUMENTS =
  "Look in my Documents, and add the files for this tax year that this return does not have.";

export function summaryScreen(
  { returns, shelves, store, conversations, connection }: AppModel,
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
      addDocuments() {
        const model = connectedModel(connection);
        if (model) void conversations.send(filing, "return", { text: ADD_DOCUMENTS, model });
        nav.show("chat");
      },
      attach: (attachmentKey, file) => void attachFile(store, filing, attachmentKey, file),
    },
  };
}
