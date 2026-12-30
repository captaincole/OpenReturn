/*
 * The last results that the project committed, so that a new app has results to show. Each is a
 * run of this app, with every wrong value. `npm run eval:… -- --publish` writes them.
 */
import type { EvalRow, EvalRun, EvalScope } from "../types";
import stored from "./runs.json";

/** What the file keeps of a run. */
export interface PublishedRun {
  evalId: string;
  model: string;
  scope: EvalScope;
  startedAt: string;
  durationMs: number;
  note?: string;
  rows: Omit<EvalRow, "detail">[];
}

const runOf = (run: PublishedRun): EvalRun => ({
  ...run,
  id: `published ${run.evalId} ${run.model} ${run.scope}`,
  status: "completed",
  total: run.rows.length,
  rows: run.rows.map((row) => ({ ...row, detail: null })),
  current: null,
  currentSince: null,
  error: null,
  published: true,
});

export const PUBLISHED_RUNS: EvalRun[] = (stored as PublishedRun[]).map(runOf);
