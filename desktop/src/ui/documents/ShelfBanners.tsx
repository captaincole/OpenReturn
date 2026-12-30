/* The lines between the add panel and the list: work in progress, results, and what to do next. */
import type { ReturnOffer } from "../../viewModels/documentGroups";
import type { WorkNow } from "../../viewModels/documentsScreen";
import { useElapsedSeconds } from "../useElapsedSeconds";

/** The work that goes on now, with the steps of the current analysis. */
export function WorkProgress({ work }: { work: WorkNow }) {
  const { words, steps, startedAt } = work;
  const elapsed = useElapsedSeconds(startedAt);
  return (
    <div
      className="rounded-xl border px-4 py-3 text-[14px]"
      style={{ background: "var(--bg-active)" }}
    >
      <div
        className="flex items-center justify-between gap-3"
        style={{ color: "var(--accent-fg)" }}
      >
        <span className="font-medium">{words}</span>
        {startedAt !== null && <span className="text-[13px] tabular-nums">{elapsed} s</span>}
      </div>
      {steps.length > 0 && (
        <ol className="mt-2 space-y-1 text-[13px]">
          {steps.map((step, index) => {
            const current = index === steps.length - 1;
            return (
              <li
                key={`${index}-${step}`}
                style={{ color: current ? "var(--text-primary)" : "var(--text-tertiary)" }}
              >
                {current ? "→" : "✓"} {step}
                {current ? "…" : ""}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export function Notice(props: { text: string; onClose: () => void }) {
  return (
    <div
      className="flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-[14px]"
      style={{ background: "var(--bg-panel)" }}
    >
      <span>{props.text}</span>
      <button
        onClick={props.onClose}
        className="shrink-0 hover:underline"
        style={{ color: "var(--text-tertiary)" }}
      >
        Close
      </button>
    </div>
  );
}

export function ModelNeeded(props: { onOpenSettings: () => void }) {
  return (
    <div
      className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[14px]"
      style={{ background: "var(--warning-bg)", color: "var(--warning-fg)" }}
    >
      <span>Your files are stored. The app needs a model to read what is in them.</span>
      <button onClick={props.onOpenSettings} className="desktop-btn shrink-0">
        Connect a model
      </button>
    </div>
  );
}

export function NotAnalyzed(props: { count: number; onAnalyze: () => void }) {
  const { count } = props;
  return (
    <div
      className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[14px]"
      style={{ background: "var(--bg-panel)" }}
    >
      <span>
        {count} {count === 1 ? "document is" : "documents are"} not analyzed yet.
      </span>
      <button onClick={props.onAnalyze} className="desktop-btn desktop-btn-primary shrink-0">
        Analyze {count === 1 ? "it" : "them"}
      </button>
    </div>
  );
}

/**
 * The returns that do not have a file of their tax year. A person can have several for one year,
 * so Cade adds a file when they ask him in the return; the button here does the same.
 */
export function ReturnOffers(props: {
  offers: ReturnOffer[];
  disabled: boolean;
  onTake: (filingId: string) => void;
}) {
  if (props.offers.length === 0) return null;
  return (
    <section className="text-[13.5px]">
      <h2 className="font-semibold">Returns that do not have a file</h2>
      <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
        Open a return and tell Cade which files to add. You can also add them here.
      </p>
      <div className="mt-3 rounded-xl border" style={{ background: "var(--bg-panel)" }}>
        {props.offers.map(({ filing, readings }) => (
          <div
            key={filing.id}
            className="flex items-center justify-between gap-4 border-b px-4 py-2.5 last:border-b-0"
          >
            <span className="min-w-0">
              <span className="font-medium">{filing.title}</span> does not have:{" "}
              <span style={{ color: "var(--text-secondary)" }}>{readings}</span>
            </span>
            <button
              onClick={() => props.onTake(filing.id)}
              disabled={props.disabled}
              className="desktop-btn h-8 shrink-0 px-3 text-[13px]"
            >
              Add to this return
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
