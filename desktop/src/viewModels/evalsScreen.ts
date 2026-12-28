/*
 * The evals: a list, and a page for each one with its runs. Only the lazy screen of the evals
 * imports this file, so a build has neither the evals nor their documents.
 */
import { PUBLISHED_RUNS } from "../../evals/published";
import { deleteRun, EVALS, latestRun, listRuns, startRun, stopRun } from "../../evals/runs";
import type { EvalDefinition, EvalRun, EvalScope } from "../../evals/types";
import { modelName } from "../core/modelConfig";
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
  /** The models that are connected, such as "anthropic/claude-haiku-5-5". */
  models: string[];
  /** The one that the next run uses; null when none is connected. */
  model: string | null;
}

export interface EvalsScreenActions {
  open(evalId: string): void;
  close(): void;
  useModel(name: string): void;
  start(scope: EvalScope): void;
  stop(): void;
  pick(runId: string): void;
  remove(runId: string): void;
  openSettings(): void;
}

type RunsByEval = Readonly<Record<string, EvalRun[]>>;

const newestFirst = (left: EvalRun, right: EvalRun) =>
  Date.parse(right.startedAt) - Date.parse(left.startedAt);

/*
 * The runs of this computer, and the ones that the project committed. The run that is going on
 * is newer than what is stored of it.
 */
function runsOf(evalId: string, stored: RunsByEval, latest: EvalRun | null): EvalRun[] {
  const published = PUBLISHED_RUNS.filter((run) => run.evalId === evalId);
  const runs = [...(stored[evalId] ?? []), ...published].sort(newestFirst);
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

/* The model of the next run: the one that the person chose, and Cade's until then. */
function nextModel({ appSettings }: AppModel) {
  const name = new StateCell<string | null>(null);
  const model = derived(
    [appSettings.connectedModels, name],
    (models, wanted) => models.find((one) => modelName(one) === wanted) ?? models.at(0) ?? null,
  );
  return { model, choose: name.set };
}

export function evalsScreen(
  model: AppModel,
  nav: Navigation,
): ViewModel<EvalsScreenState, EvalsScreenActions> {
  const { kernel, appSettings } = model;
  const picked = new StateCell<string | null>(null);
  const stored = storedRuns(model);
  const next = nextModel(model);

  const state = derived(
    [stored, latestRun, nav.openEval, picked, appSettings.connectedModels, next.model],
    (saved, latest, openId, pickedId, models, chosen): EvalsScreenState => {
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
        models: models.map(modelName),
        model: chosen && modelName(chosen),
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
        const chosen = next.model.get();
        const evalId = nav.openEval.get();
        if (!chosen || !evalId || state.get().running) return;
        picked.set(null);
        void startRun({ kernel, model: chosen, evalId, scope });
      },
      useModel: next.choose,
      stop: stopRun,
      pick: picked.set,
      remove: (runId) => void deleteRun(kernel.db, runId),
      openSettings: () => nav.show("settings"),
    },
  };
}
