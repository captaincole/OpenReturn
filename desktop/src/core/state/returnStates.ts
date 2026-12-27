/*
 * What is recorded for each return, and what the engine computes from it. Each return has a
 * state of its own, so what is read late for one return cannot show in another. A return that
 * a screen shows is read again after each write to its tables.
 */
import type { ScenarioInputs } from "@openreturn/engine";
import type { TaxFactRow } from "../../../../engine/src/facts/rows";
import type { EngineEvaluationSummary } from "../../engine/engineClient";
import { inputsChangedAt } from "../draftStatus";
import type {
  FilingRecord,
  FilingStore,
  OpenQuestionRecord,
  RequestedActionRecord,
  StoredDecisionRow,
  UserDocumentRecord,
} from "../filingStore";
import type { DatabaseWrites } from "./databaseWrites";
import { StateCell, type Readable } from "./readable";

export interface ReturnState {
  facts: TaxFactRow[];
  decisions: StoredDecisionRow[];
  openQuestions: OpenQuestionRecord[];
  requestedActions: RequestedActionRecord[];
  documents: UserDocumentRecord[];
  /** The last change of an answer; null with no answers. */
  changedAt: string | null;
  /** Null until the engine computed the return. */
  summary: EngineEvaluationSummary | null;
}

const NOTHING_READ: ReturnState = {
  facts: [],
  decisions: [],
  openQuestions: [],
  requestedActions: [],
  documents: [],
  changedAt: null,
  summary: null,
};

/* The tables that a return is read from. */
const TABLES = [
  "tax_facts",
  "assumptions",
  "ai_decisions",
  "open_questions",
  "requested_actions",
  "user_documents",
  "filings",
];

/** What the engine computes a return from, and when an answer last changed. */
export async function readReturnInputs(store: FilingStore, { id, taxYear }: FilingRecord) {
  /* First: an answer that comes in while the others are read counts as a later change. */
  const changedAt = await inputsChangedAt(id);
  const [facts, assumptions, decisions] = await Promise.all([
    store.listFacts(id),
    store.listAssumptions(id),
    store.listDecisions(id),
  ]);
  return { inputs: { filing: { id, taxYear }, facts, assumptions, decisions }, changedAt };
}

interface Entry {
  filing: FilingRecord;
  cell: StateCell<ReturnState>;
  /** The reading that runs now. */
  reading: Promise<void> | null;
  /** Something was written since that reading began. */
  outOfDate: boolean;
}

export interface Evaluator {
  evaluate(inputs: ScenarioInputs): Promise<EngineEvaluationSummary>;
}

export class ReturnStates {
  private readonly entries = new Map<string, Entry>();
  private readonly none = new StateCell(NOTHING_READ);

  constructor(
    private readonly store: FilingStore,
    private readonly engine: Evaluator,
    writes: DatabaseWrites,
  ) {
    writes.listen(TABLES, () => this.refreshWatched());
  }

  /** The state of a return; an empty one for no return. */
  of(filing: FilingRecord | null): Readable<ReturnState> {
    return filing ? this.entryOf(filing).cell : this.none;
  }

  /** Reads the return again. Calls that come during a reading share the next one. */
  refresh(filing: FilingRecord): Promise<void> {
    const entry = this.entryOf(filing);
    entry.outOfDate = true;
    entry.reading ??= this.readUntilCurrent(entry);
    return entry.reading;
  }

  /** Drops what is known of a deleted return. */
  forget(filing: FilingRecord): void {
    const entry = this.entries.get(filing.id);
    if (!entry) return;
    entry.outOfDate = entry.reading !== null;
    entry.cell.set(NOTHING_READ);
  }

  private entryOf(filing: FilingRecord): Entry {
    const known = this.entries.get(filing.id);
    if (known) return known;
    const cell = new StateCell(NOTHING_READ, () => void this.refresh(filing));
    const entry: Entry = { filing, cell, reading: null, outOfDate: false };
    this.entries.set(filing.id, entry);
    return entry;
  }

  private refreshWatched(): void {
    for (const { filing, cell } of this.entries.values())
      if (cell.watched) void this.refresh(filing);
  }

  private async readUntilCurrent(entry: Entry): Promise<void> {
    while (entry.outOfDate) {
      entry.outOfDate = false;
      try {
        await this.readOnce(entry);
      } catch (err) {
        console.error("[return] could not be read:", err);
      }
    }
    /* In the same step as the last look at outOfDate, so no write falls between the two. */
    entry.reading = null;
  }

  private async readOnce({ filing, cell }: Entry): Promise<void> {
    const { inputs, changedAt } = await readReturnInputs(this.store, filing);
    const [openQuestions, requestedActions, documents] = await Promise.all([
      this.store.listOpenQuestions(filing.id),
      this.store.listRequestedActions(filing.id),
      this.store.listDocuments(filing.id),
    ]);
    const { facts, decisions } = inputs;
    const records = { facts, decisions, openQuestions, requestedActions, documents, changedAt };
    cell.update((state) => ({ ...state, ...records }));
    const summary = await this.engine.evaluate(inputs);
    cell.update((state) => ({ ...state, summary }));
  }
}
