/*
 * Evals: how well the connected model reads documents through this app. A list of the evals,
 * and a page for each one: start it, watch it, and look at what earlier runs got wrong.
 * Development runs only: the documents are in the repository.
 */
import { scoreOf } from "../../evals/types";
import type { AppModel } from "../core/state/appModel";
import { evalsScreen, type EvalSummary } from "../viewModels/evalsScreen";
import type { Navigation } from "../viewModels/navigation";
import { EvalPage } from "./evals/EvalPage";
import { dateOf, madeBy, PANEL, percent, SECONDARY, TERTIARY } from "./evals/evalText";
import { useViewModel } from "./useViewModel";

function EvalCard(props: { shown: EvalSummary; onOpen: () => void }) {
  const { definition, runs } = props.shown;
  const last = runs.at(0);
  return (
    <button
      onClick={props.onOpen}
      className="group flex w-full cursor-pointer items-start justify-between gap-6 rounded-2xl border p-5 text-left transition-colors hover:border-[var(--accent-fg)] hover:bg-[var(--bg-hover)]"
      style={PANEL}
    >
      <span className="min-w-0">
        <span className="block text-[16px] font-semibold">{definition.title}</span>
        <span className="mt-1 block text-[13.5px] leading-relaxed" style={SECONDARY}>
          {definition.about}
        </span>
        <span className="mt-2.5 block text-[13px]" style={TERTIARY}>
          {last
            ? `${last.status === "running" ? "Running now" : `Latest result: ${dateOf(last)}, ${madeBy(last)}`} · ${last.model} · ${last.rows.length} of ${last.total} documents`
            : "Not run yet"}
        </span>
        <span
          className="mt-3 block text-[13.5px] font-medium group-hover:underline"
          style={{ color: "var(--accent-fg)" }}
        >
          {last ? "See the results, or start your own run" : "Start a run"} →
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

export function EvalsView(props: { model: AppModel; nav: Navigation }) {
  const [state, actions] = useViewModel(() => evalsScreen(props.model, props.nav));
  const { evals, open } = state;
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[900px] px-8 py-9">
        {open ? (
          <EvalPage key={open.definition.id} open={open} state={state} actions={actions} />
        ) : (
          <div className="space-y-7">
            <header>
              <h1 className="text-[26px] font-semibold tracking-tight">Evals</h1>
              <p className="mt-1.5 max-w-[680px] text-[14.5px] leading-relaxed" style={SECONDARY}>
                How well a model reads documents through this app. The taxpayers are made up or
                public; your own returns are not used. Open an eval to see each wrong value, or to
                run it with a model that you connected.
              </p>
            </header>
            <div className="space-y-3">
              {evals.map((one) => (
                <EvalCard
                  key={one.definition.id}
                  shown={one}
                  onOpen={() => actions.open(one.definition.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
