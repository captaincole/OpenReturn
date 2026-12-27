/* The lines between the add panel and the list: work in progress, results, and what to do next. */
import { readingTitle, type ShelfReading } from "../../core/documentShelf";
import type { FilingRecord } from "../../core/filingStore";

/** The work that goes on now, with the steps of the current analysis. */
export function WorkProgress(props: {
  working: string;
  steps: string[];
  /** Null when no analysis runs: then no seconds are shown. */
  startedAt: number | null;
  elapsed: number;
}) {
  const { working, steps, startedAt, elapsed } = props;
  return (
    <div
      className="rounded-xl border px-4 py-3 text-[14px]"
      style={{ background: "var(--bg-active)" }}
    >
      <div
        className="flex items-center justify-between gap-3"
        style={{ color: "var(--accent-fg)" }}
      >
        <span className="font-medium">{working}</span>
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

/** A return that has not used readings of its tax year, with the button that adds them. */
export function ReturnOffer(props: {
  filing: FilingRecord;
  toUse: ShelfReading[];
  disabled: boolean;
  onTake: () => void;
}) {
  const { filing, toUse } = props;
  return (
    <div
      className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[14px]"
      style={{ background: "var(--bg-panel)" }}
    >
      <span>
        <span className="font-semibold">{filing.title}</span> has not used {toUse.length}{" "}
        {toUse.length === 1 ? "reading" : "readings"} for {filing.taxYear}:{" "}
        <span style={{ color: "var(--text-secondary)" }}>{toUse.map(readingTitle).join(", ")}</span>
      </span>
      <button
        onClick={props.onTake}
        disabled={props.disabled}
        className="desktop-btn desktop-btn-primary shrink-0"
      >
        Add to this return
      </button>
    </div>
  );
}
