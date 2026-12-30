/* The words, figures and colors that the Evals screen shares. */
import type { EvalRun } from "../../../evals/types";

export const HEADING = "text-[12.5px] font-semibold uppercase tracking-wider";
export const TERTIARY = { color: "var(--text-tertiary)" };
export const SECONDARY = { color: "var(--text-secondary)" };
export const PANEL = { background: "var(--bg-panel)" };

export const percent = (share: number | null) =>
  share === null ? "—" : `${(share * 100).toFixed(1)}%`;
export const valueText = (value: unknown) =>
  value === undefined || value === null || value === "" ? "nothing" : JSON.stringify(value);

export function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

const DAY = { month: "short", day: "numeric", year: "numeric" } as const;
const TIME = { hour: "numeric", minute: "2-digit" } as const;

/** The day of a run, and the time for a run of this computer: it can have several in a day. */
export const dateOf = ({ startedAt, published }: EvalRun) =>
  new Date(startedAt).toLocaleString("en-US", published ? DAY : { ...DAY, ...TIME });

export const STATUS_WORDS: Record<EvalRun["status"], string> = {
  running: "Running",
  completed: "Done",
  stopped: "Stopped",
  failed: "Failed",
};

/** Who made a run: a person on this computer, or the project. */
export const madeBy = (run: EvalRun) => (run.published ? "by the OpenReturn project" : "by you");

export function shareColor(share: number | null): string {
  if (share === null) return "var(--danger-fg)";
  return share === 1 ? "var(--positive-fg)" : "var(--warning-fg)";
}
