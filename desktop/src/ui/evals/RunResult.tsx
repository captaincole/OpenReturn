/* What one run gave: its score, the document Cade reads now, and each document's misses. */
import { useState } from "react";
import { scoreOf, type EvalRow, type EvalRun } from "../../../evals/types";
import { useElapsedSeconds } from "../useElapsedSeconds";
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

/* What went wrong is what a person looks for: the documents that are all right wait for a click. */
function DocumentRows({ rows }: { rows: EvalRow[] }) {
  const [showAll, setShowAll] = useState(false);
  const worstFirst = [...rows].sort((left, right) => (left.share ?? -1) - (right.share ?? -1));
  const perfect = rows.filter((row) => row.share === 1).length;
  const shown = showAll ? worstFirst : worstFirst.filter((row) => row.share !== 1);
  return (
    <div className="rounded-xl border" style={PANEL}>
      {shown.map((row) => (
        <DocumentRow key={row.id} row={row} />
      ))}
      {perfect > 0 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="w-full px-4 py-2.5 text-left text-[13.5px] font-medium hover:underline"
          style={{ color: "var(--accent-fg)" }}
        >
          {showAll ? "Show only the mistakes" : `Show the ${perfect} with every value right`}
        </button>
      )}
    </div>
  );
}

export function RunResult(props: { run: EvalRun; onStop: () => void }) {
  const { run } = props;
  const score = scoreOf(run.rows);
  const seconds = useElapsedSeconds(run.currentSince);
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
          <button onClick={props.onStop} className="desktop-btn h-8 shrink-0 px-3 text-[13px]">
            Stop after this one
          </button>
        </div>
      )}
      {run.error && (
        <div className="text-[14px]" style={{ color: "var(--danger-fg)" }}>
          {run.error}
        </div>
      )}
      {run.rows.length > 0 && <DocumentRows rows={run.rows} />}
    </div>
  );
}
