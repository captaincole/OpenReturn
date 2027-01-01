/* The Ledger of a return: what is recorded, what was decided, and what Cade did. */
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import { attachFile, confirmUnchanged } from "../core/cadeActions";
import { saveDocumentAs } from "../core/documentExport";
import { draftNote } from "../core/draftStatus";
import { categoryFor } from "../core/factCategory";
import type {
  FilingRecord,
  OpenQuestionRecord,
  RequestedActionRecord,
  StoredDecisionRow,
  UserDocumentRecord,
} from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import { derived, StateCell } from "../core/state/readable";
import type { ReturnState } from "../core/state/returnStates";
import type { TraceTurn } from "../core/trace";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import { factValueOf } from "./factValue";
import type { LedgerTab, Navigation } from "./navigation";
import type { ViewModel } from "./viewModel";

export interface NewFact {
  category: string;
  key: string;
  value: string;
  source: string;
}

export interface LedgerDocument extends UserDocumentRecord {
  /** Why a filled form is out of date. */
  note: string | null;
}

export interface LedgerScreenState {
  tab: LedgerTab;
  /** Each tab with its label, in the order of the toolbar. */
  tabs: [LedgerTab, string][];
  filter: string;
  /** The fact that the person types; null while the form is closed. */
  newFact: NewFact | null;
  facts: TaxFactRow[];
  decisions: StoredDecisionRow[];
  selectedDecisionId: string | null;
  taxYear: number;
  priorYear: EngineEvaluationSummary["priorYear"] | null;
  openQuestions: OpenQuestionRecord[];
  requestedActions: RequestedActionRecord[];
  attachments: EngineEvaluationSummary["attachments"];
  documents: LedgerDocument[];
  canSaveDocuments: boolean;
  /** What Cade did, and whether the filter hides some of it; null until it is read. */
  activity: { turns: TraceTurn[]; hasTurns: boolean } | null;
}

export interface LedgerScreenActions {
  showTab(tab: LedgerTab): void;
  filterBy(words: string): void;
  toggleNewFact(): void;
  writeNewFact(change: Partial<NewFact>): void;
  saveNewFact(): void;
  deleteFact(factId: string): void;
  selectDecision(decisionId: string): void;
  confirmUnchanged(field: string): void;
  resolveQuestion(questionId: string): void;
  dismissAction(actionId: string): void;
  attach(attachmentKey: string, file: File): void;
  saveDocument(documentId: string): void;
  openDocuments(): void;
}

interface Choices {
  filter: string;
  addingFact: boolean;
  newFact: NewFact;
}

const EMPTY_FACT: NewFact = { category: "identity", key: "", value: "", source: "" };
const FIRST_CHOICES: Choices = { filter: "", addingFact: false, newFact: EMPTY_FACT };

const isOpen = ({ status }: { status: string }) => status === "open";

function tabsOf(saved: ReturnState): [LedgerTab, string][] {
  const { summary, facts, decisions, openQuestions, requestedActions, documents } = saved;
  const priorYear = summary?.priorYear;
  const derivedCount = priorYear?.hasPriorYearReturn ? ` (${priorYear.derivedFacts.length})` : "";
  const waiting = openQuestions.filter(isOpen).length + requestedActions.filter(isOpen).length;
  return [
    ["facts", `Tax Facts (${facts.length})`],
    ["decisions", `AI Decisions (${decisions.length})`],
    ["priorYear", `Prior Year${derivedCount}`],
    ["questions", `Questions & Actions (${waiting})`],
    ["documents", `Documents (${documents.length})`],
    ["activity", "Activity"],
  ];
}

/** Keeps what has the words in one of its texts. */
const having =
  (words: string) =>
  <T>(items: T[], textsOf: (item: T) => string[]): T[] =>
    items.filter((item) => textsOf(item).some((text) => text.toLowerCase().includes(words)));

const textsOfTurn = (turn: TraceTurn) => [
  turn.message,
  turn.error ?? "",
  ...turn.steps.map((step) => step.name),
];

type FromReturn = Omit<
  LedgerScreenState,
  "tab" | "filter" | "newFact" | "selectedDecisionId" | "canSaveDocuments"
>;

function shownOf(
  saved: ReturnState,
  turns: TraceTurn[] | null,
  filter: string,
  taxYear: number,
): FromReturn {
  const { summary, changedAt } = saved;
  const matching = having(filter.trim().toLowerCase());
  return {
    tabs: tabsOf(saved),
    facts: matching(saved.facts, (fact) => [fact.key, fact.category, fact.sourceNote ?? ""]),
    decisions: matching(saved.decisions, (one) => [one.decisionKey, one.rationale]),
    taxYear,
    priorYear: summary?.priorYear.hasPriorYearReturn ? summary.priorYear : null,
    openQuestions: saved.openQuestions,
    requestedActions: saved.requestedActions,
    attachments: summary?.attachments ?? [],
    documents: saved.documents.map((document) => ({
      ...document,
      note: draftNote(document, summary?.forms ?? [], changedAt),
    })),
    activity: turns && { turns: matching(turns, textsOfTurn), hasTurns: turns.length > 0 },
  };
}

function ledgerActions(
  { store, kernel }: AppModel,
  nav: Navigation,
  filing: FilingRecord,
  choices: StateCell<Choices>,
): LedgerScreenActions {
  const choose = (change: Partial<Choices>) => choices.update((now) => ({ ...now, ...change }));
  return {
    showTab: nav.ledgerTab.set,
    filterBy: (filter) => choose({ filter }),
    toggleNewFact: () => choose({ addingFact: !choices.get().addingFact }),
    writeNewFact: (change) => choose({ newFact: { ...choices.get().newFact, ...change } }),
    saveNewFact() {
      const { category, key, value, source } = choices.get().newFact;
      if (!key.trim() || !source.trim()) return;
      void store.recordFact(filing.id, filing.taxYear, {
        category: categoryFor(key.trim(), category.trim()),
        key: key.trim(),
        value: factValueOf(value),
        sourceNote: source.trim(),
      });
      choose({ addingFact: false, newFact: { ...EMPTY_FACT, category } });
    },
    deleteFact: (factId) => void store.deleteFact(factId),
    selectDecision: nav.selectedDecision.set,
    confirmUnchanged: (field) => void confirmUnchanged(filing, field),
    resolveQuestion: (questionId) => void store.resolveOpenQuestion(questionId),
    dismissAction: (actionId) => void store.setRequestedActionStatus(actionId, "dismissed"),
    attach: (attachmentKey, file) => void attachFile(store, filing, attachmentKey, file),
    saveDocument: (documentId) => void saveDocumentAs(kernel, documentId),
    openDocuments: () => nav.show("documents"),
  };
}

export function ledgerScreen(
  model: AppModel,
  nav: Navigation,
  filing: FilingRecord,
): ViewModel<LedgerScreenState, LedgerScreenActions> {
  const choices = new StateCell(FIRST_CHOICES);
  const canSaveDocuments = model.kernel.blobs.saveExportPdf !== undefined;
  const state = derived(
    [
      model.returns.of(filing),
      model.activity(filing.id),
      choices,
      nav.ledgerTab,
      nav.selectedDecision,
    ],
    (saved, turns, { filter, addingFact, newFact }, tab, selectedDecisionId) => ({
      ...shownOf(saved, turns, filter, filing.taxYear),
      tab,
      filter,
      newFact: addingFact ? newFact : null,
      selectedDecisionId,
      canSaveDocuments,
    }),
  );
  return { state, actions: ledgerActions(model, nav, filing, choices) };
}
