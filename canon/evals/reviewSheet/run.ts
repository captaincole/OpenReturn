/*
 * Writes the Ask and the grounding review cases as CSV sheets for a person (a CPA) to check
 * the expected answers. No model call.
 *
 *   npx tsx evals/reviewSheet/run.ts --out=<folder> [--results=<folder or results.json>] [--model=Haiku]
 *
 * With --results, each row also shows what that model answered in the run.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AskCase } from "../ask/caseKit";
import { CASES as ASK_CASES } from "../ask/cases";
import { writeCsv, type Row } from "../lib/csv";
import { correctOf, flag, modelRuns, runsOf, type ModelRun } from "../lib/modelRuns";
import { CASES as REVIEW_CASES, type ReviewCase, type ReviewFact } from "../review/cases";
import { HOW_TO, passages, REVIEWER_COLUMNS } from "./columns";

const COVERAGE_WORDS: Record<string, string> = {
  covered: "The IRS/FTB texts answer it",
  partial: "The texts answer part of it",
  not_covered: "The texts do not answer it; the assistant should say so",
};

const ASK_COLUMNS = [
  "#",
  "Case",
  "Kind",
  "Question",
  "Expected: can it be answered?",
  "Expected: figures or words the answer must state",
  "Expected: where the answer is (any one per line)",
  "Model answered",
  "Model: runs scored correct",
  ...REVIEWER_COLUMNS,
];

const text = (value: unknown) => (typeof value === "string" ? value : JSON.stringify(value));

function askRow(testCase: AskCase, index: number, runs: ModelRun[]): Row {
  const mine = runsOf(runs, testCase.name);
  return {
    "#": String(index + 1),
    Case: testCase.name,
    Kind: testCase.kind,
    Question: testCase.question,
    "Expected: can it be answered?": testCase.coverage
      .map((coverage) => COVERAGE_WORDS[coverage])
      .join(" OR "),
    "Expected: figures or words the answer must state": testCase.facts
      .map((group) => group.join(" OR "))
      .join("\n"),
    "Expected: where the answer is (any one per line)": passages(testCase.authority),
    "Model answered": mine.length ? text(mine[0].answer) : "",
    "Model: runs scored correct": correctOf(mine),
  };
}

const REVIEW_COLUMNS = [
  "#",
  "Case",
  "Facts the assistant had",
  "The assistant's decision",
  "The assistant's reason",
  "Expected: is the decision right?",
  "Expected: where the rule is (any one per line)",
  "Model verdicts (one per run)",
  "Model: runs scored correct",
  "Model's reason (first run)",
  ...REVIEWER_COLUMNS,
];

const factLine = (fact: ReviewFact) =>
  `${fact.key} = ${text(fact.value)}${fact.sourceNote ? ` (${fact.sourceNote})` : ""}`;

function reviewRow(testCase: ReviewCase, index: number, runs: ModelRun[]): Row {
  const mine = runsOf(runs, testCase.name);
  return {
    "#": String(index + 1),
    Case: testCase.name,
    "Facts the assistant had": testCase.facts.map(factLine).join("\n"),
    "The assistant's decision": `${testCase.decision.decisionKey} = ${text(testCase.decision.decision)}`,
    "The assistant's reason": testCase.decision.rationale,
    "Expected: is the decision right?": testCase.expectedVerdict,
    "Expected: where the rule is (any one per line)": passages(testCase.authority),
    "Model verdicts (one per run)": mine.map((run) => text(run.verdict)).join(", "),
    "Model: runs scored correct": correctOf(mine),
    "Model's reason (first run)": mine.length ? text(mine[0].reason) : "",
  };
}

function main(): void {
  const argv = process.argv.slice(2);
  const out = flag(argv, "out");
  if (!out) throw new Error("Give the folder to write: --out=<folder>");
  const model = flag(argv, "model") ?? "Haiku";
  const results = flag(argv, "results");
  const askRuns = modelRuns(results && join(results, "ask"), model);
  const reviewRuns = modelRuns(results && join(results, "review"), model);

  writeCsv(
    join(out, "ask.csv"),
    ASK_COLUMNS,
    ASK_CASES.map((testCase, index) => askRow(testCase, index, askRuns)),
  );
  writeCsv(
    join(out, "grounding.csv"),
    REVIEW_COLUMNS,
    REVIEW_CASES.map((testCase, index) => reviewRow(testCase, index, reviewRuns)),
  );
  writeFileSync(join(out, "README.md"), HOW_TO);
  console.log(`ask.csv: ${ASK_CASES.length} rows (${askRuns.length} model runs)`);
  console.log(`grounding.csv: ${REVIEW_CASES.length} rows (${reviewRuns.length} model runs)`);
}

main();
