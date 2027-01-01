/* Ask the Tax Code: the earlier questions, the open one, and the one Canon works on now. */
import type { Jurisdiction } from "../../../cade/src/canon/jurisdictions";
import type { AskTurn } from "../core/askTurn";
import type { AskThreadRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import type { RunningQuestion } from "../core/state/questions";
import { derived, following, StateCell, type Readable } from "../core/state/readable";
import { chartsOf, type ChartOf } from "./charts";
import type { ViewModel } from "./viewModel";

export interface AskScreenState {
  threads: AskThreadRecord[];
  /** A question is open; else the screen shows its start. */
  isOpen: boolean;
  /** The answered questions of the open thread. */
  turns: AskTurn[];
  /** The question that Canon works on, when it belongs to the open thread. */
  running: RunningQuestion | null;
  problem: string | null;
  /** Canon works on a question, in this thread or in another one. */
  busy: boolean;
  canonReady: boolean;
  draft: string;
  searchFederal: boolean;
  searchCalifornia: boolean;
  chartOf: ChartOf;
}

export interface AskScreenActions {
  open(threadId: string): void;
  startNew(): void;
  write(question: string): void;
  searchFederal(on: boolean): void;
  searchCalifornia(on: boolean): void;
  ask(): void;
}

interface Choices {
  draft: string;
  searchFederal: boolean;
  searchCalifornia: boolean;
}

const FIRST_CHOICES: Choices = { draft: "", searchFederal: true, searchCalifornia: true };

/* With both switches off, Canon searches everything. */
function jurisdictionsOf({ searchFederal, searchCalifornia }: Choices): Jurisdiction[] {
  const all = searchFederal === searchCalifornia;
  if (all) return ["federal", "CA"];
  return searchFederal ? ["federal"] : ["CA"];
}

function askState(
  model: AppModel,
  openThread: Readable<string | null>,
  choices: Readable<Choices>,
): Readable<AskScreenState> {
  const { questions, connection } = model;
  const chartOf = chartsOf(model);
  const openTurns = following(openThread, (threadId) => questions.of(threadId));
  return derived(
    [
      questions.threads,
      openThread,
      openTurns,
      questions.running,
      questions.problems,
      connection,
      choices,
    ],
    (threads, threadId, turns, asked, problems, { canonReady }, chosen): AskScreenState => ({
      ...chosen,
      threads,
      isOpen: threadId !== null,
      turns: turns.filter((turn) => turn.id !== asked?.turnId),
      running: asked?.threadId === threadId ? asked : null,
      problem: (threadId && problems[threadId]) || null,
      busy: asked !== null,
      canonReady,
      chartOf,
    }),
  );
}

/** `openThread` is kept by the app: the question is still open after a look at the law. */
export function askScreen(
  model: AppModel,
  openThread: StateCell<string | null>,
): ViewModel<AskScreenState, AskScreenActions> {
  const { questions, connection } = model;
  const choices = new StateCell(FIRST_CHOICES);
  const state = askState(model, openThread, choices);
  const choose = (change: Partial<Choices>) => choices.update((now) => ({ ...now, ...change }));

  return {
    state,
    actions: {
      open: openThread.set,
      startNew: () => openThread.set(null),
      write: (draft) => choose({ draft }),
      searchFederal: (searchFederal) => choose({ searchFederal }),
      searchCalifornia: (searchCalifornia) => choose({ searchCalifornia }),
      ask() {
        const question = choices.get().draft.trim();
        if (!question || !connection.get().canonReady) return;
        const jurisdictions = jurisdictionsOf(choices.get());
        const threadId = questions.ask({ threadId: openThread.get(), question, jurisdictions });
        if (!threadId) return;
        choose({ draft: "" });
        openThread.set(threadId);
      },
    },
  };
}
