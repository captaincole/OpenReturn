/*
 * npx tsx --env-file=.env evals/prior-year/run.ts [model…] [--tier=smoke|politician|all] [--case=<substr>]
 * Runs the production vision-first prior-year return ingest workflow on each
 * available fixture in a throwaway SQLite DB, then evaluates @openreturn/engine
 * and scores extraction + derived 2025 facts.
 */

import { PDFDocument } from "@cantoo/pdf-lib";
import { evaluateScenario, priorYearWorkpaper } from "@openreturn/engine";
import {
  PRIOR_YEAR_RETURN_KEYS,
  type PriorYearForm1040FactValue,
  type PriorYearForm540FactValue,
  type PriorYearRecurringSourcesFactValue,
  type PriorYearSchedule1FactValue,
} from "@openreturn/engine/facts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createPriorYearRun } from "../../src/mastra/db/priorYearIngestRuns";
import { listFacts, type TaxFactRow } from "../../src/mastra/db/taxFacts";
import { runPriorReturnIngestFromBytes } from "../../src/mastra/workflows/ingestPriorReturn";
import { modelsFromArgs, useModel, type EvalModel } from "../lib/models";
import { freshScope } from "../lib/scope";
import "../lib/tempDb";
import { loadPriorYearCases, type PriorYearEvalCase, type PriorYearEvalTier } from "./cases";

const REPO = path.resolve(__dirname, "../../..");
const DEFAULT_OUT_DIR = path.join(REPO, ".scratch/evals/prior-year");

interface FieldCheck {
  field: string;
  expected: unknown;
  actual: unknown;
  ok: boolean;
}

function checkEqual(checks: FieldCheck[], field: string, expected: unknown, actual: unknown): void {
  checks.push({ field, expected, actual, ok: actual === expected });
}

function checkRecordLines(
  checks: FieldCheck[],
  prefix: string,
  expectedLines: Record<string, number> | undefined,
  actualRecord: Record<string, unknown> | undefined,
): void {
  for (const [line, expectedVal] of Object.entries(expectedLines ?? {})) {
    checkEqual(checks, `${prefix}.${line}`, expectedVal, actualRecord?.[line]);
  }
}

function scoreMeta(
  checks: FieldCheck[],
  exp: PriorYearEvalCase["expected"],
  form1040: PriorYearForm1040FactValue | undefined,
  recurring: PriorYearRecurringSourcesFactValue | undefined,
  formsDetected: readonly string[],
): void {
  checkEqual(checks, "returnYear", exp.returnYear, form1040?.returnYear);
  if (exp.filingStatus !== undefined) {
    checkEqual(checks, "filingStatus", exp.filingStatus, form1040?.filingStatus);
  }
  if (exp.itemized !== undefined) checkEqual(checks, "itemized", exp.itemized, form1040?.itemized);
  if (exp.hasForeignAccounts !== undefined) {
    checkEqual(
      checks,
      "hasForeignAccounts",
      exp.hasForeignAccounts,
      Boolean(recurring?.hasForeignAccounts),
    );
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
}

function scoreCase(
  testCase: PriorYearEvalCase,
  written: readonly TaxFactRow[],
  derivedMap: ReadonlyMap<string, unknown>,
  formsDetected: readonly string[],
): FieldCheck[] {
  const byKey = new Map(written.map((row) => [row.key, row.value]));
  const form1040 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form1040) as
    PriorYearForm1040FactValue | undefined;
  const schedule1 = byKey.get(PRIOR_YEAR_RETURN_KEYS.schedule1) as
    PriorYearSchedule1FactValue | undefined;
  const form540 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form540) as
    PriorYearForm540FactValue | undefined;
  const recurring = byKey.get(PRIOR_YEAR_RETURN_KEYS.recurringSources) as
    PriorYearRecurringSourcesFactValue | undefined;

  const checks: FieldCheck[] = [];
  const exp = testCase.expected;
  scoreMeta(checks, exp, form1040, recurring, formsDetected);
  checkRecordLines(checks, "1040", exp.form1040Lines, form1040?.lines as Record<string, unknown>);
  checkRecordLines(
    checks,
    "sched1",
    exp.schedule1Lines,
    schedule1 as unknown as Record<string, unknown>,
  );
  checkRecordLines(checks, "540", exp.form540Lines, form540?.lines as Record<string, unknown>);
  for (const [key, expectedVal] of Object.entries(exp.derived2025 ?? {})) {
    checkEqual(checks, `derived.${key}`, expectedVal, derivedMap.get(key));
  }
  return checks;
}

async function loadCasePdfBytes(pdfPaths: readonly string[]): Promise<Uint8Array> {
  if (pdfPaths.length === 1) return new Uint8Array(readFileSync(pdfPaths[0]));
  const merged = await PDFDocument.create();
  for (const file of pdfPaths) {
    const src = await PDFDocument.load(readFileSync(file));
    const copied = await merged.copyPages(src, src.getPageIndices());
    for (const page of copied) merged.addPage(page);
  }
  return new Uint8Array(await merged.save());
}

async function evalOneCase(model: EvalModel, testCase: PriorYearEvalCase) {
  useModel("CADE", model);
  const { scope } = await freshScope();
  const bytes = await loadCasePdfBytes(testCase.pdfPaths);
  const filename = `${testCase.id}.pdf`;
  const runId = await createPriorYearRun(scope, { documentId: `eval-${testCase.id}`, filename });

  const out = await runPriorReturnIngestFromBytes({
    scope,
    runId,
    filingTaxYear: testCase.expected.returnYear + 1,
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
  const derivedMap = new Map(workpaper.derivedFacts.map((item) => [item.key, item.value]));
  const checks = scoreCase(testCase, written, derivedMap, out.formsDetected);
  const passed = checks.filter((item) => item.ok).length;

  return {
    model: model.label,
    caseId: testCase.id,
    tier: testCase.tier,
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

function parseFlags(argv: readonly string[]): {
  caseFilter?: string;
  tier: PriorYearEvalTier | "all";
  outDir: string;
} {
  const caseFilter = argv.find((arg) => arg.startsWith("--case="))?.slice(7);
  const tierRaw = argv.find((arg) => arg.startsWith("--tier="))?.slice(7);
  const tier =
    tierRaw === "smoke" || tierRaw === "politician" || tierRaw === "all" ? tierRaw : "all";
  const outDir = argv.find((arg) => arg.startsWith("--out="))?.slice(6) ?? DEFAULT_OUT_DIR;
  return { caseFilter, tier, outDir };
}

async function main() {
  const argv = process.argv.slice(2);
  const { caseFilter, tier, outDir } = parseFlags(argv);
  const models = modelsFromArgs(argv);
  const cases = loadPriorYearCases({ caseFilter, tier });
  if (cases.length === 0) {
    throw new Error(
      `No matching prior-year eval fixtures found (tier=${tier}, filter=${caseFilter ?? "all"})`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  const results = [];
  for (const model of models) {
    for (const testCase of cases) {
      console.log(`\nRunning [${testCase.tier}] ${testCase.id} on ${model.label}...`);
      const res = await evalOneCase(model, testCase);
      results.push(res);
      console.log(
        `  ${res.caseId}: ${res.passed}/${res.total} (${Math.round(res.score * 100)}%) in ${(res.durationMs / 1000).toFixed(1)}s` +
          ` | ${res.pageCount}pp | forms: ${res.formsDetected.join(", ")}` +
          ` | tokens: ${res.tokens.input} in / ${res.tokens.output} out`,
      );
      for (const fail of res.failures) {
        console.log(
          `    MISS ${fail.field}: expected ${JSON.stringify(fail.expected)}, got ${JSON.stringify(fail.actual)}`,
        );
      }
      if (res.warnings.length > 0) console.log(`    warnings: ${res.warnings.join(" | ")}`);
    }
  }
  const outPath = path.join(outDir, "results.json");
  writeFileSync(outPath, JSON.stringify(results, null, 2));
  console.log(`\nWrote ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
