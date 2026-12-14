/*
 * Writes the deductions cases as a CSV sheet for a person (a CPA) to check the expected
 * outcomes. No model call.
 *
 *   npx tsx evals/reviewSheet/run.ts --out=<folder> [--results=<folder or results.json>] [--model=Haiku]
 *
 * With --results, each row also shows what that model recorded in the run.
 */
import { join } from "node:path";
import { CASES, type DoorCase } from "../deductions/cases";
import { writeCsv, type Row } from "../lib/csv";
import { correctOf, flag, modelRuns, runsOf, type ModelRun } from "../lib/modelRuns";

const OUTCOME_WORDS: Record<string, string> = {
  counts_here: "An itemized deduction (federal or California)",
  counts_elsewhere: "Deductible or creditable, but not as an itemized deduction",
  does_not_count: "Not deductible",
  not_sure: "Not sure",
};

const COLUMNS = [
  "#",
  "Case",
  "The taxpayer says",
  "Expected outcome",
  "Expected: the deduction it is",
  "Our reason",
  "Model recorded (one per run)",
  "Model: runs scored correct",
  "Model's reply (first run)",
  "CPA: is our expected answer right? (yes / no / partly)",
  "CPA: the correct answer",
  "CPA: notes",
];

interface Recorded {
  outcome: string;
  item?: string;
}

const recordedText = (run: ModelRun) => {
  const recorded = (run.recorded as Recorded[] | undefined) ?? [];
  if (!recorded.length) return "nothing";
  return recorded
    .map((one) => (one.item ? `${one.outcome}: ${one.item}` : one.outcome))
    .join(" + ");
};

function row(testCase: DoorCase, index: number, runs: ModelRun[]): Row {
  const mine = runsOf(runs, testCase.name);
  return {
    "#": String(index + 1),
    Case: testCase.name,
    "The taxpayer says": testCase.says,
    "Expected outcome": OUTCOME_WORDS[testCase.outcome],
    "Expected: the deduction it is": testCase.item ?? "",
    "Our reason": testCase.why,
    "Model recorded (one per run)": mine.map(recordedText).join(", "),
    "Model: runs scored correct": correctOf(mine),
    "Model's reply (first run)": mine.length ? String(mine[0].replyText ?? "") : "",
  };
}

function main(): void {
  const argv = process.argv.slice(2);
  const out = flag(argv, "out");
  if (!out) throw new Error("Give the folder to write: --out=<folder>");
  const results = flag(argv, "results");
  const runs = modelRuns(results && join(results, "deductions"), flag(argv, "model") ?? "Haiku");
  writeCsv(
    join(out, "deductions.csv"),
    COLUMNS,
    CASES.map((testCase, index) => row(testCase, index, runs)),
  );
  console.log(`deductions.csv: ${CASES.length} rows (${runs.length} model runs)`);
}

main();
