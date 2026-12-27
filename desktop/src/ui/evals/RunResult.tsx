/* What one run gave: its score, the document Cade reads now, and each document's misses. */
import { useEffect, useState } from "react";
import { stopRun } from "../../../evals/runs";
import { scoreOf, type EvalRow, type EvalRun } from "../../../evals/types";
import { PANEL, percent, SECONDARY, shareColor, TERTIARY, valueText } from "./evalText";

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

export function RunResult(props: { run: EvalRun }) {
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
