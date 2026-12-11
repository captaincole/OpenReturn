/*
 * npx tsx --env-file=.env evals/prior-year/run.ts [model…] [--case=<substr>]   (from cade)
 * Runs the production vision-first prior-year return ingest workflow on each
 * available fixture in a throwaway SQLite DB, then evaluates @openreturn/engine
 * and scores extraction + derived 2025 facts.
 */

import { evaluateScenario, priorYearWorkpaper } from "@openreturn/engine";
import { PRIOR_YEAR_RETURN_KEYS, type PriorYearForm1040FactValue } from "@openreturn/engine/facts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createPriorYearRun } from "../../src/mastra/db/priorYearIngestRuns";
import { listFacts } from "../../src/mastra/db/taxFacts";
import { runPriorReturnIngestFromBytes } from "../../src/mastra/workflows/ingestPriorReturn";
import { modelsFromArgs, useModel, type EvalModel } from "../lib/models";
import { freshScope } from "../lib/scope";
import "../lib/tempDb";
import { loadPriorYearCases, type PriorYearEvalCase } from "./cases";

const REPO = path.resolve(__dirname, "../../..");
const OUT_DIR = path.join(REPO, ".scratch/evals/prior-year");

interface FieldCheck {
  field: string;
  expected: unknown;
  actual: unknown;
  ok: boolean;
}

function checkEqual(checks: FieldCheck[], field: string, expected: unknown, actual: unknown): void {
  checks.push({ field, expected, actual, ok: actual === expected });
}

function scoreCase(
  testCase: PriorYearEvalCase,
  form1040: PriorYearForm1040FactValue | undefined,
  derivedMap: ReadonlyMap<string, unknown>,
  formsDetected: readonly string[],
): FieldCheck[] {
  const checks: FieldCheck[] = [];
  const exp = testCase.expected;
  checkEqual(checks, "returnYear", exp.returnYear, form1040?.returnYear);
  if (exp.filingStatus !== undefined)
    checkEqual(checks, "filingStatus", exp.filingStatus, form1040?.filingStatus);
  if (exp.itemized !== undefined) checkEqual(checks, "itemized", exp.itemized, form1040?.itemized);
  for (const [line, expectedVal] of Object.entries(exp.form1040Lines ?? {})) {
    const actual = (form1040?.lines as Record<string, unknown> | undefined)?.[line];
    checkEqual(checks, `1040.${line}`, expectedVal, actual);
  }
  for (const [key, expectedVal] of Object.entries(exp.derived2025 ?? {})) {
    checkEqual(checks, `derived.${key}`, expectedVal, derivedMap.get(key));
  }
  for (const name of exp.dependentFirstNames ?? []) {
    const found = (form1040?.dependents ?? []).some((dep) =>
      dep.firstName?.toLowerCase().includes(name.toLowerCase()),
    );
    checkEqual(checks, `dependent.${name}`, true, found);
  }
  for (const formCode of exp.mustDetectForms ?? []) {
    checkEqual(checks, `triage.${formCode}`, true, formsDetected.includes(formCode));
  }
  return checks;
}

async function evalOneCase(model: EvalModel, testCase: PriorYearEvalCase) {
  useModel("CADE", model);
  const { scope } = await freshScope();
  const bytes = new Uint8Array(readFileSync(testCase.pdfPath));
  const filename = path.basename(testCase.pdfPath);
  const runId = await createPriorYearRun(scope, { documentId: `eval-${testCase.id}`, filename });

  const out = await runPriorReturnIngestFromBytes({
    scope,
    runId,
    filingTaxYear: 2025,
    filename,
    bytes,
  });

  const written = await listFacts(scope, { filingId: scope.filingId, limit: 2000 });
  const scenario = evaluateScenario({
    filing: { id: scope.filingId, taxYear: 2025 },
    facts: written,
    decisions: [],
  });
  const workpaper = priorYearWorkpaper(scenario);
  const form1040 = written.find((row) => row.key === PRIOR_YEAR_RETURN_KEYS.form1040)?.value as
    PriorYearForm1040FactValue | undefined;
  const derivedMap = new Map(workpaper.derivedFacts.map((item) => [item.key, item.value]));
  const checks = scoreCase(testCase, form1040, derivedMap, out.formsDetected);
  const passed = checks.filter((item) => item.ok).length;

  return {
    model: model.label,
    caseId: testCase.id,
    pageCount: out.pageCount,
    formsDetected: out.formsDetected,
    factsWritten: out.factsWritten,
    warnings: [...out.warnings, ...workpaper.warnings],
    tokens: out.tokens,
    durationMs: out.durationMs,
    passed,
    total: checks.length,
    score: checks.length > 0 ? passed / checks.length : 1,
    failures: checks.filter((item) => !item.ok),
    workpaper,
  };
}

async function main() {
  const caseArg = process.argv
    .slice(2)
    .find((arg) => arg.startsWith("--case="))
    ?.slice(7);
  const models = modelsFromArgs(process.argv.slice(2));
  const cases = loadPriorYearCases(caseArg);
  if (cases.length === 0)
    throw new Error(`No matching prior-year eval fixtures found (filter=${caseArg ?? "all"})`);

  mkdirSync(OUT_DIR, { recursive: true });
  const results = [];
  for (const model of models) {
    for (const testCase of cases) {
      console.log(`\nRunning ${testCase.id} on ${model.label}...`);
      const res = await evalOneCase(model, testCase);
      results.push(res);
      console.log(
        `  ${res.caseId}: ${res.passed}/${res.total} (${Math.round(res.score * 100)}%) in ${(res.durationMs / 1000).toFixed(1)}s` +
          ` | ${res.pageCount}pp | forms: ${res.formsDetected.join(", ")}` +
          ` | tokens: ${res.tokens.input} in / ${res.tokens.output} out`,
      );
      if (res.failures.length > 0) {
        for (const fail of res.failures) {
          console.log(
            `    MISS ${fail.field}: expected ${JSON.stringify(fail.expected)}, got ${JSON.stringify(fail.actual)}`,
          );
        }
      }
      if (res.warnings.length > 0) console.log(`    warnings: ${res.warnings.join(" | ")}`);
    }
  }
  const outPath = path.join(OUT_DIR, "results.json");
  writeFileSync(outPath, JSON.stringify(results, null, 2));
  console.log(`\nWrote ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
