/*
 * Reads the result files of an eval run, so a review sheet can show what one model answered
 * next to each case. A run writes results.json; a folder can hold several.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export interface ModelRun {
  model: string;
  case: string;
  run: number;
  /* The eval's own score of this run: 1 is correct. */
  score?: number;
  [field: string]: unknown;
}

interface ResultFile {
  results?: ModelRun[];
  cases?: { model: string; name: string; run: number; score: number }[];
}

/* The runs of one result file, each with the score the eval gave it. */
function scoredRuns(file: string): ModelRun[] {
  const { results = [], cases = [] } = JSON.parse(readFileSync(file, "utf8")) as ResultFile;
  return results.map((run) => ({
    ...run,
    score: cases.find(
      (scored) => scored.model === run.model && scored.name === run.case && scored.run === run.run,
    )?.score,
  }));
}

function resultFiles(path: string): string[] {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return path.endsWith("results.json") ? [path] : [];
  return readdirSync(path).flatMap((name) => resultFiles(join(path, name)));
}

/* Every run of the model whose label contains `model`, from the result files under `path`. */
export function modelRuns(path: string | undefined, model: string): ModelRun[] {
  if (!path) return [];
  const runs = resultFiles(path).flatMap(scoredRuns);
  return runs
    .filter((run) => run.model.toLowerCase().includes(model.toLowerCase()))
    .sort((first, second) => first.run - second.run);
}

export const runsOf = (runs: ModelRun[], caseName: string) =>
  runs.filter((run) => run.case === caseName);

/* "1 of 2": how many of these runs the eval scored correct. Empty with no runs. */
export const correctOf = (runs: ModelRun[]): string =>
  runs.length ? `${runs.filter((run) => run.score === 1).length} of ${runs.length}` : "";

/* `--out=folder` on the command line: the value of the flag, or undefined. */
export function flag(argv: string[], name: string): string | undefined {
  const prefix = `--${name}=`;
  return argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
}
