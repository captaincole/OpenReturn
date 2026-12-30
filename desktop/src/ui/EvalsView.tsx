/*
 * Evals: how well the connected model reads documents through this app. A list of the evals,
 * and a page for each one: start it, watch it, and look at what earlier runs got wrong.
 * Development runs only: the documents are in the repository.
 */
import type { AppModel } from "../core/state/appModel";
import { evalsScreen, type EvalSummary, type ModelResult } from "../viewModels/evalsScreen";
import type { Navigation } from "../viewModels/navigation";
import { EvalPage } from "./evals/EvalPage";
import { dateOf, madeBy, PANEL, percent, SECONDARY, TERTIARY } from "./evals/evalText";
import { useViewModel } from "./useViewModel";

const CARD =
  "group flex min-h-[132px] cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-colors hover:border-[var(--accent-fg)] hover:bg-[var(--bg-hover)]";
const ACCENT = { color: "var(--accent-fg)" };

/* The last result of one model. A click opens its wrong values. */
function ModelCard(props: { result: ModelResult; onOpen: () => void }) {
  const { run, title, documents, mean } = props.result;
  return (
    <button onClick={props.onOpen} className={CARD} style={PANEL}>
      <span className="flex w-full items-baseline justify-between gap-4">
        <span className="min-w-0 truncate text-[15px] font-semibold" title={run.model}>
          {title}
        </span>
        <span className="shrink-0 text-[22px] font-semibold tabular-nums">{percent(mean)}</span>
      </span>
      <span className="block text-[13px] leading-relaxed" style={TERTIARY}>
        {documents}
        <br />
        {run.status === "running" ? "Running now" : dateOf(run)}, {madeBy(run)}
      </span>
      <span className="text-[13.5px] font-medium group-hover:underline" style={ACCENT}>
        See the results →
      </span>
    </button>
  );
}

function EvalSection(props: { shown: EvalSummary; onOpen: (runId?: string) => void }) {
  const { definition, models } = props.shown;
  return (
    <section aria-label={definition.title}>
      <h2 className="text-[17px] font-semibold">{definition.title}</h2>
      <p className="mt-1 mb-3.5 max-w-[680px] text-[13.5px] leading-relaxed" style={SECONDARY}>
        {definition.about}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {models.map((result) => (
          <ModelCard
            key={result.run.model}
            result={result}
            onOpen={() => props.onOpen(result.run.id)}
          />
        ))}
        <button onClick={() => props.onOpen()} className={`${CARD} border-dashed`}>
          <span className="text-[15px] font-semibold">Your own run</span>
          <span className="block text-[13px] leading-relaxed" style={TERTIARY}>
            Choose a model that you connected, and compare it with these.
          </span>
          <span className="text-[13.5px] font-medium group-hover:underline" style={ACCENT}>
            Start a run →
          </span>
        </button>
      </div>
    </section>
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
                public; your own returns are not used. Each card is the last result of one model,
                and the score is the share that it read right.
              </p>
            </header>
            <div className="space-y-10">
              {evals.map((one) => (
                <EvalSection
                  key={one.definition.id}
                  shown={one}
                  onOpen={(runId) => actions.open(one.definition.id, runId)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
