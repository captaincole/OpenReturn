/* What each document shelf holds, and what the returns have taken from it. */
import type {
  DocumentShelf,
  ShelfDocument,
  ShelfProfile,
  ShelfReading,
  ShelfUse,
} from "../documentShelf";
import type { DatabaseWrites } from "./databaseWrites";
import type { Readable } from "./readable";
import { savedState, type Saved } from "./rereading";

export interface ShelfState {
  documents: ShelfDocument[];
  readings: ShelfReading[];
  /** The readings that each return has taken, by the return's id. */
  usesByFiling: Readonly<Record<string, ShelfUse[]>>;
}

const EMPTY_SHELF: ShelfState = { documents: [], readings: [], usesByFiling: {} };
const TABLES = ["shelf_documents", "shelf_readings", "shelf_uses"];

export class ShelfStates {
  private readonly shelves: Record<ShelfProfile, Saved<ShelfState>>;
  /** How many facts, in all returns, came from each document. */
  readonly factCounts: Readable<ReadonlyMap<string, number>>;

  constructor(shelf: DocumentShelf, writes: DatabaseWrites) {
    const stateOf = (profile: ShelfProfile) =>
      savedState({
        what: "shelf",
        writes,
        tables: TABLES,
        nothing: EMPTY_SHELF,
        async read() {
          const [documents, readings, usesByFiling] = await Promise.all([
            shelf.listDocuments(profile),
            shelf.listReadings(profile),
            shelf.listUsesByFiling(),
          ]);
          return { documents, readings, usesByFiling };
        },
      });
    this.shelves = { you: stateOf("you"), demo: stateOf("demo"), study: stateOf("study") };
    this.factCounts = savedState<ReadonlyMap<string, number>>({
      what: "facts of the documents",
      writes,
      tables: ["shelf_fact_sources", "tax_facts"],
      nothing: new Map(),
      read: () => shelf.factCounts(),
    }).state;
  }

  of(profile: ShelfProfile): Readable<ShelfState> {
    return this.shelves[profile].state;
  }

  refresh(profile: ShelfProfile): Promise<void> {
    return this.shelves[profile].refresh();
  }
}
