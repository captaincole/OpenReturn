/*
 * The evals: a list, and a page for each one with its runs. Only the lazy screen of the evals
 * imports this file, so a build has neither the evals nor their documents.
 */
import { deleteRun, EVALS, latestRun, listRuns, startRun, stopRun } from "../../evals/runs";
import type { EvalDefinition, EvalRun, EvalScope } from "../../evals/types";
import type { AppModel } from "../core/state/appModel";
import { derived, StateCell } from "../core/state/readable";
import { savedState } from "../core/state/rereading";
import type { Navigation } from "./navigation";
import type { ViewModel } from "./viewModel";

export interface EvalSummary {
  definition: EvalDefinition;
  /** The newest first. */
  runs: EvalRun[];
}

export interface EvalsScreenState {
  evals: EvalSummary[];
  open: EvalSummary | null;
  /** The run that the page shows: the one that the person picked, or the newest. */
  shown: EvalRun | null;
  running: EvalRun | null;
  /** "anthropic/claude-haiku-5-5" */
  modelName: string;
  modelReady: boolean;
}

export interface EvalsScreenActions {
  open(evalId: string): void;
  close(): void;
  start(scope: EvalScope): void;
  stop(): void;
  pick(runId: string): void;
  remove(runId: string): void;
  openSettings(): void;
}

type RunsByEval = Readonly<Record<string, EvalRun[]>>;

/* The run that is going on is newer than what is stored of it. */
function runsOf(evalId: string, stored: RunsByEval, latest: EvalRun | null): EvalRun[] {
  const runs = stored[evalId] ?? [];
  const isNewer = latest?.evalId === evalId && (latest.status === "running" || latest.total === 0);
  return isNewer ? [latest, ...runs.filter((run) => run.id !== latest.id)] : runs;
}

/* What is stored of every run, by eval. */
const storedRuns = ({ kernel, writes }: AppModel) =>
  savedState<RunsByEval>({
    what: "runs of the evals",
    writes,
    tables: ["evals.eval_runs", "evals.eval_rows"],
    nothing: {},
    async read() {
      const lists = EVALS.map(async ({ id }) => [id, await listRuns(kernel.db, id)] as const);
      return Object.fromEntries(await Promise.all(lists));
    },
  }).state;

export function evalsScreen(
  model: AppModel,
  nav: Navigation,
): ViewModel<EvalsScreenState, EvalsScreenActions> {
  const { kernel, connection } = model;
  const picked = new StateCell<string | null>(null);
  const stored = storedRuns(model);

  const state = derived(
    [stored, latestRun, nav.openEval, picked, connection],
    (saved, latest, openId, pickedId, { cadeModel, ready }): EvalsScreenState => {
      const evals = EVALS.map((definition) => ({
        definition,
        runs: runsOf(definition.id, saved, latest),
      }));
      const open = evals.find(({ definition }) => definition.id === openId) ?? null;
      return {
        evals,
        open,
        shown: open?.runs.find((run) => run.id === pickedId) ?? open?.runs[0] ?? null,
        running: latest?.status === "running" ? latest : null,
        modelName: cadeModel ? `${cadeModel.provider}/${cadeModel.model}` : "the model",
        modelReady: ready,
      };
    },
  );
  const show = (evalId: string | null) => {
    picked.set(null);
    nav.openEval.set(evalId);
  };

  return {
    state,
    actions: {
      open: show,
      close: () => show(null),
      start(scope) {
        const { cadeModel } = connection.get();
        const evalId = nav.openEval.get();
        if (!cadeModel || !evalId || state.get().running) return;
        picked.set(null);
        void startRun({ kernel, model: cadeModel, evalId, scope });
      },
      stop: stopRun,
      pick: picked.set,
      remove: (runId) => void deleteRun(kernel.db, runId),
      openSettings: () => nav.show("settings"),
    },
  };
}
