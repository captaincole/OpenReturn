/* The page of one eval: start it, read a run, and choose an earlier run. */
import { useState } from "react";
import { scoreOf, type EvalDefinition, type EvalRun, type EvalScope } from "../../../evals/types";
import {
  dateOf,
  duration,
  HEADING,
  PANEL,
  percent,
  SECONDARY,
  STATUS_WORDS,
  TERTIARY,
} from "./evalText";
import { RunResult } from "./RunResult";

function StartRun(props: {
  definition: EvalDefinition;
  running: EvalRun | null;
  modelReady: boolean;
  onStart: (scope: EvalScope) => void;
  onOpenSettings: () => void;
}) {
  const { definition, running, modelReady } = props;
  return (
    <section>
      <h2 className={`${HEADING} mb-3`} style={TERTIARY}>
        Start a run
      </h2>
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
              onClick={() => props.onStart(scope)}
              disabled={running !== null || !modelReady}
              className={`desktop-btn shrink-0 ${scope === "short" ? "desktop-btn-primary" : ""}`}
            >
              Start {scope} run
            </button>
          </div>
        ))}
      </div>
      {!modelReady && (
        <p className="mt-2.5 text-[13.5px]" style={SECONDARY}>
          A run needs a model.{" "}
          <button
            onClick={props.onOpenSettings}
            className="font-medium hover:underline"
            style={{ color: "var(--accent-fg)" }}
          >
            Connect one in Settings
          </button>
        </p>
      )}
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
  onDelete: (run: EvalRun) => void;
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
                {run.model}
              </span>
              <span style={SECONDARY}>
                {STATUS_WORDS[run.status]} · {run.rows.length} of {run.total}
              </span>
              <span className="text-right font-semibold tabular-nums">
                {percent(scoreOf(run.rows).mean)}
              </span>
            </button>
            <button
              onClick={() => props.onDelete(run)}
              disabled={run.status === "running"}
              className="desktop-btn h-7 px-2 text-[12px]"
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
  definition: EvalDefinition;
  runs: EvalRun[];
  running: EvalRun | null;
  modelReady: boolean;
  onBack: () => void;
  onStart: (scope: EvalScope) => void;
  onDelete: (run: EvalRun) => void;
  onOpenSettings: () => void;
}) {
  const { definition, runs, running, modelReady } = props;
  const [picked, setPicked] = useState<string | null>(null);
  const shown = runs.find((run) => run.id === picked) ?? runs[0];
  return (
    <div className="space-y-8">
      <div>
        <button
          onClick={props.onBack}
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

      <StartRun
        definition={definition}
        running={running}
        modelReady={modelReady}
        onStart={(scope) => {
          setPicked(null);
          props.onStart(scope);
        }}
        onOpenSettings={props.onOpenSettings}
      />

      {shown && (
        <section>
          <h2 className={`${HEADING} mb-3`} style={TERTIARY}>
            {STATUS_WORDS[shown.status]} · {dateOf(shown)} · {shown.model}
            {shown.durationMs > 0 && ` · ${duration(shown.durationMs)}`}
          </h2>
          <RunResult run={shown} />
        </section>
      )}

      {runs.length > 0 && (
        <RunList runs={runs} shownId={shown?.id} onPick={setPicked} onDelete={props.onDelete} />
      )}
    </div>
  );
}
