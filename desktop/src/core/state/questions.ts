/*
 * The questions of Ask the Tax Code: the earlier ones, their answers, and the one that Canon
 * works on now. An answer is stored under its own question, whatever is on the screen.
 */
import type { Jurisdiction } from "../../../../cade/src/canon/jurisdictions";
import { askQuestion, readAskThread, type AskTurn } from "../askTurn";
import type { AskThreadRecord, FilingStore } from "../filingStore";
import { modelErrorText } from "../modelErrorText";
import type { DatabaseWrites } from "./databaseWrites";
import { StateCell, type Readable } from "./readable";
import { savedState, type Saved } from "./rereading";

export interface RunningQuestion {
  threadId: string;
  turnId: string;
  question: string;
  steps: string[];
  startedAt: number;
}

export interface NewQuestion {
  /** The thread that the question goes on; null when it begins one. */
  threadId: string | null;
  question: string;
  jurisdictions: Jurisdiction[];
}

export class Questions {
  readonly threads: Readable<AskThreadRecord[]>;
  /** Canon answers one question at a time. */
  readonly running: Readable<RunningQuestion | null>;
  /** Why a question could not be asked, by thread. */
  readonly problems: Readable<Readonly<Record<string, string>>>;

  private readonly runningCell = new StateCell<RunningQuestion | null>(null);
  private readonly problemCell = new StateCell<Readonly<Record<string, string>>>({});
  private readonly turns = new Map<string, Saved<AskTurn[]>>();
  private readonly noTurns = new StateCell<AskTurn[]>([]);

  constructor(
    store: FilingStore,
    private readonly writes: DatabaseWrites,
  ) {
    this.running = this.runningCell;
    this.problems = this.problemCell;
    this.threads = savedState<AskThreadRecord[]>({
      what: "questions",
      writes,
      tables: ["ask_threads"],
      nothing: [],
      read: () => store.listAskThreads(),
    }).state;
  }

  /** The questions and answers of one thread; none for no thread. */
  of(threadId: string | null): Readable<AskTurn[]> {
    return threadId ? this.turnsOf(threadId).state : this.noTurns;
  }

  /**
   * Begins to answer a question, and gives the id of its thread at once, so a screen can open
   * it. Null while Canon works on another question: this one is not asked.
   */
  ask({ threadId, question, jurisdictions }: NewQuestion): string | null {
    if (this.runningCell.get()) return null;
    const id = threadId ?? crypto.randomUUID();
    const turnId = crypto.randomUUID();
    this.runningCell.set({ threadId: id, turnId, question, steps: [], startedAt: Date.now() });
    this.problemCell.update(({ [id]: _solved, ...others }) => others);
    void this.answer({ threadId: id, turnId, first: threadId === null, question, jurisdictions });
    return id;
  }

  private async answer(
    asked: Omit<Parameters<typeof askQuestion>[0], "onStage"> & { threadId: string },
  ): Promise<void> {
    const onStage = (words: string) =>
      this.runningCell.update((now) => now && { ...now, steps: [...now.steps, words] });
    try {
      await askQuestion({ ...asked, onStage });
      /* The answer is read before the question stops running, so the screen shows one of them. */
      await this.turnsOf(asked.threadId).refresh();
    } catch (err) {
      const problem = modelErrorText(err);
      this.problemCell.update((problems) => ({ ...problems, [asked.threadId]: problem }));
    } finally {
      this.runningCell.set(null);
    }
  }

  private turnsOf(threadId: string): Saved<AskTurn[]> {
    const known = this.turns.get(threadId);
    if (known) return known;
    const turns = savedState<AskTurn[]>({
      what: "answers",
      writes: this.writes,
      tables: ["ask_turns"],
      nothing: [],
      read: async () => (await readAskThread(threadId))?.turns ?? [],
    });
    this.turns.set(threadId, turns);
    return turns;
  }
}
