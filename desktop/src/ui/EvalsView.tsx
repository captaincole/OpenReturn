/*
 * Evals: how well the connected model reads documents through this app. A list of the evals,
 * and a page for each one: start it, watch it, and look at what earlier runs got wrong.
 * Development runs only: the documents are in the repository.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { deleteRun, EVALS, latestRun, listRuns, onRunChange, startRun } from "../../evals/runs";
import { scoreOf, type EvalDefinition, type EvalRun } from "../../evals/types";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";
import { EvalPage } from "./evals/EvalPage";
import { dateOf, PANEL, percent, SECONDARY, TERTIARY } from "./evals/evalText";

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
