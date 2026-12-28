/* The page of one eval: start it, read a run, and choose an earlier run. */
import { scoreOf, type EvalRun } from "../../../evals/types";
import type {
  EvalsScreenActions,
  EvalsScreenState,
  EvalSummary,
} from "../../viewModels/evalsScreen";
import {
  dateOf,
  duration,
  HEADING,
  madeBy,
  PANEL,
  percent,
  SECONDARY,
  STATUS_WORDS,
  TERTIARY,
} from "./evalText";
import { RunResult } from "./RunResult";

/* The model of the next run. Settings connects another one. */
function ModelChoice(props: {
  models: string[];
  chosen: string | null;
  onChoose: (name: string) => void;
  onOpenSettings: () => void;
}) {
  const { models, chosen } = props;
  const settings = (words: string) => (
    <button
      onClick={props.onOpenSettings}
      className="font-medium hover:underline"
      style={{ color: "var(--accent-fg)" }}
    >
      {words}
    </button>
  );
  if (chosen === null)
    return (
      <p className="mb-3 text-[13.5px]" style={SECONDARY}>
        A run needs a model. {settings("Connect one in Settings")}
      </p>
    );
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 text-[13.5px]">
      <label className="flex items-center gap-2.5">
        Model
        <select
          value={chosen}
          onChange={(event) => props.onChoose(event.target.value)}
          className="desktop-input"
        >
          {models.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      {settings("Connect another in Settings")}
      <span style={TERTIARY}>
        A run costs model calls. It goes on while you use another screen.
      </span>
    </div>
  );
}

function StartRun(props: {
  definition: EvalSummary["definition"];
  state: EvalsScreenState;
  actions: EvalsScreenActions;
}) {
  const { definition, actions } = props;
  const { running, models, model } = props.state;
  return (
    <section>
      <h2 className={`${HEADING} mb-3`} style={TERTIARY}>
        Start your own run
      </h2>
      <ModelChoice
        models={models}
        chosen={model}
        onChoose={actions.useModel}
        onOpenSettings={actions.openSettings}
      />
      <div className="grid grid-cols-2 gap-3">
        {(["short", "full"] as const).map((scope) => (
          <div
            key={scope}
            className="flex items-center justify-between gap-4 rounded-xl border p-4"
            style={PANEL}
          >
            <div>
              <div className="text-[14.5px] font-semibold">
                {scope === "short" ? "Short" : "Full"}
              </div>
              <div className="mt-0.5 text-[13px]" style={SECONDARY}>
                {definition.scopes[scope]}
              </div>
            </div>
            <button
              onClick={() => actions.start(scope)}
              disabled={running !== null || model === null}
              className={`desktop-btn shrink-0 ${scope === "short" ? "desktop-btn-primary" : ""}`}
            >
              Start {scope} run
            </button>
          </div>
        ))}
      </div>
      {running && running.evalId !== definition.id && (
        <p className="mt-2.5 text-[13.5px]" style={SECONDARY}>
          Another eval is running. One runs at a time.
        </p>
      )}
    </section>
  );
}

function RunList(props: {
  runs: EvalRun[];
  shownId: string | undefined;
  onPick: (runId: string) => void;
  onDelete: (runId: string) => void;
}) {
  return (
    <section>
      <h2 className={`${HEADING} mb-3`} style={TERTIARY}>
        Runs
      </h2>
      <div className="rounded-xl border" style={PANEL}>
        {props.runs.map((run) => (
          <div
            key={run.id}
            className="flex items-center gap-3 border-b px-4 py-2 last:border-b-0"
            style={{ background: run.id === props.shownId ? "var(--bg-active)" : undefined }}
          >
            <button
              onClick={() => props.onPick(run.id)}
              className="grid min-w-0 flex-1 grid-cols-[1.1fr_1.6fr_0.8fr_0.8fr] gap-3 text-left text-[13.5px]"
            >
              <span>{dateOf(run)}</span>
              <span className="truncate" style={SECONDARY}>
                {run.model}, {madeBy(run)}
              </span>
              <span style={SECONDARY}>
                {STATUS_WORDS[run.status]} · {run.rows.length} of {run.total}
              </span>
              <span className="text-right font-semibold tabular-nums">
                {percent(scoreOf(run.rows).mean)}
              </span>
            </button>
            <button
              onClick={() => props.onDelete(run.id)}
              disabled={run.status === "running"}
              className={`desktop-btn h-7 px-2 text-[12px] ${run.published ? "invisible" : ""}`}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function EvalPage(props: {
  open: EvalSummary;
  state: EvalsScreenState;
  actions: EvalsScreenActions;
}) {
  const { definition, runs } = props.open;
  const { shown } = props.state;
  const { actions } = props;
  return (
    <div className="space-y-8">
      <div>
        <button
          onClick={actions.close}
          className="text-[13.5px] font-medium hover:underline"
          style={{ color: "var(--accent-fg)" }}
        >
          ← All evals
        </button>
        <h1 className="mt-3 text-[26px] font-semibold tracking-tight">{definition.title}</h1>
        <p className="mt-1.5 max-w-[680px] text-[14.5px] leading-relaxed" style={SECONDARY}>
          {definition.about}
        </p>
      </div>

      {shown && (
        <section>
          <h2 className={`${HEADING} mb-3`} style={TERTIARY}>
            {STATUS_WORDS[shown.status]} · {dateOf(shown)} · {shown.model}
            {shown.durationMs > 0 && ` · ${duration(shown.durationMs)}`} · {madeBy(shown)}
          </h2>
          {shown.note && (
            <p className="mb-3 text-[13.5px]" style={SECONDARY}>
              {shown.note}
            </p>
          )}
          <RunResult run={shown} onStop={actions.stop} />
        </section>
      )}

      <StartRun definition={definition} state={props.state} actions={actions} />

      {runs.length > 0 && (
        <RunList runs={runs} shownId={shown?.id} onPick={actions.pick} onDelete={actions.remove} />
      )}
    </div>
  );
}
