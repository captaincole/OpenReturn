/*
 * Evals: how well the connected model reads documents through this app. A list of the evals,
 * and a page for each one: start it, watch it, and look at what earlier runs got wrong.
 * Development runs only: the documents are in the repository.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  deleteRun,
  EVALS,
  latestRun,
  listRuns,
  onRunChange,
  startRun,
  stopRun,
} from "../../evals/runs";
import {
  scoreOf,
  type EvalDefinition,
  type EvalRow,
  type EvalRun,
  type EvalScope,
} from "../../evals/types";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";

const HEADING = "text-[12.5px] font-semibold uppercase tracking-wider";
const TERTIARY = { color: "var(--text-tertiary)" };
const SECONDARY = { color: "var(--text-secondary)" };
const PANEL = { background: "var(--bg-panel)" };

const percent = (share: number | null) => (share === null ? "—" : `${(share * 100).toFixed(1)}%`);
const valueText = (value: unknown) =>
  value === undefined || value === null || value === "" ? "nothing" : JSON.stringify(value);

function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

const dateOf = (run: EvalRun) =>
  new Date(run.startedAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const STATUS_WORDS: Record<EvalRun["status"], string> = {
  running: "Running",
  completed: "Done",
  stopped: "Stopped",
  failed: "Failed",
};

function shareColor(share: number | null): string {
  if (share === null) return "var(--danger-fg)";
  return share === 1 ? "var(--positive-fg)" : "var(--warning-fg)";
}

function Figure(props: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-4" style={PANEL}>
      <div className="text-[12.5px]" style={TERTIARY}>
        {props.label}
      </div>
      <div className="mt-1 text-[21px] font-semibold tabular-nums">{props.value}</div>
    </div>
  );
}

function DocumentRow(props: { row: EvalRow }) {
  const { row } = props;
  return (
    <div className="border-b px-4 py-2.5 last:border-b-0">
      <div className="flex items-baseline justify-between gap-4 text-[14px]">
        <span className="min-w-0 truncate">{row.name}</span>
        <span className="shrink-0 tabular-nums" style={TERTIARY}>
          {row.seconds.toFixed(1)} s ·{" "}
          <span className="font-semibold" style={{ color: shareColor(row.share) }}>
            {row.share === null ? "not recorded" : `${Math.round(row.share * 100)}%`}
          </span>
        </span>
      </div>
      {row.note && (
        <div className="mt-1 text-[13px]" style={SECONDARY}>
          {row.note}
        </div>
      )}
      {row.wrong.map((miss, index) => (
        <div key={`${miss.field}-${index}`} className="mt-1 text-[13px]" style={SECONDARY}>
          <span className="font-mono text-[12.5px]">{miss.field}</span>: should be{" "}
          {valueText(miss.expected)}, read as {valueText(miss.got)}
        </div>
      ))}
    </div>
  );
}

/* Seconds since Cade began the current document, so a long one does not look stuck. */
function useSeconds(current: string | null): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (current === null) return;
    const started = Date.now();
    setSeconds(0);
    const timer = setInterval(() => setSeconds(Math.round((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [current]);
  return seconds;
}

function RunResult(props: { run: EvalRun }) {
  const { run } = props;
  const score = scoreOf(run.rows);
  const seconds = useSeconds(run.current);
  /* What went wrong is what a person looks for. */
  const rows = [...run.rows].sort((left, right) => (left.share ?? -1) - (right.share ?? -1));
  return (
    <div className="space-y-4" data-testid="eval-run">
      <div className="grid grid-cols-4 gap-3">
        <Figure label="Values read right" value={percent(score.mean)} />
        <Figure label="Perfect" value={`${score.perfect} of ${score.read}`} />
        <Figure label="Nothing recorded" value={String(score.notRead)} />
        <Figure label="Documents" value={`${run.rows.length} of ${run.total}`} />
      </div>
      {run.current !== null && (
        <div
          className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 text-[14px]"
          style={{ background: "var(--bg-active)" }}
        >
          <span className="min-w-0 truncate">
            <span className="font-semibold">{run.current}</span> · {seconds} s
          </span>
          <button onClick={stopRun} className="desktop-btn h-8 shrink-0 px-3 text-[13px]">
            Stop after this one
          </button>
        </div>
      )}
      {run.error && (
        <div className="text-[14px]" style={{ color: "var(--danger-fg)" }}>
          {run.error}
        </div>
      )}
      {rows.length > 0 && (
        <div className="rounded-xl border" style={PANEL}>
          {rows.map((row) => (
            <DocumentRow key={row.id} row={row} />
          ))}
        </div>
      )}
    </div>
  );
}

function EvalPage(props: {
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
                onClick={() => {
                  setPicked(null);
                  props.onStart(scope);
                }}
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
        <section>
          <h2 className={`${HEADING} mb-3`} style={TERTIARY}>
            Runs
          </h2>
          <div className="rounded-xl border" style={PANEL}>
            {runs.map((run) => (
              <div
                key={run.id}
                className="flex items-center gap-3 border-b px-4 py-2 last:border-b-0"
                style={{ background: run.id === shown?.id ? "var(--bg-active)" : undefined }}
              >
                <button
                  onClick={() => setPicked(run.id)}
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
      )}
    </div>
  );
}

function EvalCard(props: { definition: EvalDefinition; last?: EvalRun; onOpen: () => void }) {
  const { definition, last } = props;
  return (
    <button
      onClick={props.onOpen}
      className="flex w-full items-start justify-between gap-6 rounded-2xl border p-5 text-left transition-colors hover:bg-[var(--bg-hover)]"
      style={PANEL}
    >
      <span className="min-w-0">
        <span className="block text-[16px] font-semibold">{definition.title}</span>
        <span className="mt-1 block text-[13.5px] leading-relaxed" style={SECONDARY}>
          {definition.about}
        </span>
        <span className="mt-2.5 block text-[13px]" style={TERTIARY}>
          {last
            ? `${last.status === "running" ? "Running now" : `Last run ${dateOf(last)}`} · ${last.model} · ${last.rows.length} of ${last.total} documents`
            : "Not run yet"}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[24px] font-semibold tabular-nums">
          {percent(last ? scoreOf(last.rows).mean : null)}
        </span>
        <span className="block text-[12.5px]" style={TERTIARY}>
          read right
        </span>
      </span>
    </button>
  );
}

export function EvalsView(props: {
  kernel: DesktopKernel;
  model: ModelConfig;
  modelReady: boolean;
  /** The eval whose page is open; null for the list. */
  openEval: string | null;
  onOpenEval: (evalId: string | null) => void;
  onOpenSettings: () => void;
}) {
  const { kernel, model, modelReady, openEval, onOpenEval } = props;
  const live = useSyncExternalStore(onRunChange, latestRun);
  const [stored, setStored] = useState<Record<string, EvalRun[]>>({});

  const refresh = useCallback(async () => {
    const lists = await Promise.all(
      EVALS.map(async (one) => [one.id, await listRuns(kernel.db, one.id)] as const),
    );
    setStored(Object.fromEntries(lists));
  }, [kernel]);
  useEffect(() => {
    void refresh();
  }, [refresh, live?.id, live?.status]);

  /* The run that is going on is newer than what is stored of it. */
  const runsOf = (evalId: string): EvalRun[] => {
    const runs = stored[evalId] ?? [];
    if (live?.evalId !== evalId || (live.status !== "running" && live.total > 0)) return runs;
    return [live, ...runs.filter((run) => run.id !== live.id)];
  };

  const definition = EVALS.find((one) => one.id === openEval);
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[900px] px-8 py-9">
        {definition ? (
          <EvalPage
            key={definition.id}
            definition={definition}
            runs={runsOf(definition.id)}
            running={live?.status === "running" ? live : null}
            modelReady={modelReady}
            onBack={() => onOpenEval(null)}
            onStart={(scope) => void startRun({ kernel, model, evalId: definition.id, scope })}
            onDelete={(run) => void deleteRun(kernel.db, run.id).then(refresh)}
            onOpenSettings={props.onOpenSettings}
          />
        ) : (
          <div className="space-y-7">
            <header>
              <h1 className="text-[26px] font-semibold tracking-tight">Evals</h1>
              <p className="mt-1.5 max-w-[680px] text-[14.5px] leading-relaxed" style={SECONDARY}>
                How well {model.provider}/{model.model} reads documents through this app. The
                taxpayers are made up or public; your own returns are not used. A run costs model
                calls, and it goes on while you use another screen.
              </p>
            </header>
            <div className="space-y-3">
              {EVALS.map((one) => (
                <EvalCard
                  key={one.id}
                  definition={one}
                  last={runsOf(one.id)[0]}
                  onOpen={() => onOpenEval(one.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
