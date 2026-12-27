/* The question Canon works on now, with the steps it has taken. */
import type { RunningQuestion } from "../../core/state/questions";
import { useElapsedSeconds } from "../useElapsedSeconds";

export function QuestionProgress({ running }: { running: RunningQuestion }) {
  const { question, steps, startedAt } = running;
  const elapsed = useElapsedSeconds(startedAt);
  return (
    <article className="space-y-3">
      <div className="text-[17px] font-semibold">{question}</div>
      <div
        className="rounded-xl border px-4 py-3.5"
        style={{ background: "var(--bg-panel)", borderColor: "var(--border-hairline)" }}
      >
        <div className="flex items-center justify-between text-[14px]">
          <span style={{ color: "var(--text-secondary)" }}>Canon is working on it</span>
          <span className="text-[13px] tabular-nums" style={{ color: "var(--text-tertiary)" }}>
            {elapsed} s
          </span>
        </div>
        <ol className="mt-2.5 space-y-1.5 text-[13.5px]">
          {steps.map((step, index) => {
            const current = index === steps.length - 1;
            return (
              <li
                key={`${index}-${step}`}
                className="flex gap-2"
                style={{ color: current ? "var(--text-primary)" : "var(--text-tertiary)" }}
              >
                <span className="w-3.5 shrink-0">{current ? "→" : "✓"}</span>
                <span>{step}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </article>
  );
}
