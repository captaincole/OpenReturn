/*
 * Puts a run in the results that the project commits. A newer run of the same model and
 * scope replaces it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { desktopDir } from "../../tests/e2e/support/paths.ts";
import type { PublishedRun } from "../published/index.ts";
import type { EvalRow, EvalRun } from "../types.ts";

const FILE = join(desktopDir, "evals/published/runs.json");

/* The replies and the tool calls stay in results.json. */
const withoutDetail = ({ detail: _detail, ...row }: EvalRow) => row;

export function publishRun(run: EvalRun, rows: EvalRow[]): string {
  const { evalId, model, scope, startedAt, durationMs } = run;
  const next: PublishedRun = {
    evalId,
    model,
    scope,
    startedAt,
    durationMs,
    rows: rows.map(withoutDetail),
  };
  const all = JSON.parse(readFileSync(FILE, "utf8")) as PublishedRun[];
  const others = all.filter(
    (one) => one.evalId !== evalId || one.model !== model || one.scope !== scope,
  );
  writeFileSync(FILE, `${JSON.stringify([...others, next], null, 2)}\n`);
  return FILE;
}
