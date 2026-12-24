/*
 * Reads each filed return in the app's window, and compares its lines, and the facts the engine
 * derives from them for the next year, with the return as filed.
 */
import { PDFDocument } from "@cantoo/pdf-lib";
import * as engineModule from "@openreturn/engine";
import type { TaxFactRow } from "@openreturn/engine/facts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openApp } from "../../e2e/support/app.ts";
import type { EvalModel } from "../lib/models.ts";
import { evalOptions } from "../lib/start.ts";
import { configOf, connect, runInPage } from "../lib/window.ts";
import { loadPriorYearCases, type PriorYearEvalCase } from "./cases.ts";
import type { PriorYearOptions } from "./options.ts";
import type { TimedReading } from "./reading.ts";
import { scoreCase } from "./score.ts";

/* The test runner loads the engine as CommonJS, with every name on `default`. */
const { evaluateScenario, priorYearWorkpaper } =
  (engineModule as { default?: typeof engineModule }).default ?? engineModule;

const READ_MS = 60 * 60_000; // more than 100 scanned pages on a slow local model
const FILING = { id: "eval", taxYear: 2025 };

async function pdfOf(pdfPaths: readonly string[]): Promise<Uint8Array> {
  if (pdfPaths.length === 1) return new Uint8Array(readFileSync(pdfPaths[0]));
  const merged = await PDFDocument.create();
  for (const file of pdfPaths) {
    const src = await PDFDocument.load(readFileSync(file));
    const copied = await merged.copyPages(src, src.getPageIndices());
    for (const page of copied) merged.addPage(page);
  }
  return new Uint8Array(await merged.save());
}

/* What the engine takes from the reading for the return of the next year. */
function workpaperOf(reading: TimedReading) {
  const facts = reading.facts.map((fact, index): TaxFactRow => ({
    ...(fact as Pick<TaxFactRow, "category" | "key" | "value" | "sourceNote">),
    id: String(index),
    userId: "eval",
    taxYear: FILING.taxYear,
    createdAt: "2026-01-01T00:00:00Z",
  }));
  return priorYearWorkpaper(evaluateScenario({ filing: FILING, facts, decisions: [] }));
}

async function evalCase(model: EvalModel, testCase: PriorYearEvalCase) {
  const reading = await runInPage<TimedReading>({
    module: "/evals/prior-year/inPage.ts",
    name: "readReturn",
    input: {
      model: configOf(model),
      filename: `${testCase.id}.pdf`,
      base64: Buffer.from(await pdfOf(testCase.pdfPaths)).toString("base64"),
    },
    what: testCase.id,
    timeoutMs: READ_MS,
  });
  const workpaper = workpaperOf(reading);
  const derived = new Map(workpaper.derivedFacts.map((item) => [item.key, item.value]));
  const checks = scoreCase(testCase, reading.facts, derived, reading.formsDetected);
  const { facts, ...rest } = reading;
  return {
    ...rest,
    model: model.label,
    caseId: testCase.id,
    factsWritten: facts.map((fact) => fact.key),
    warnings: [...reading.warnings, ...workpaper.warnings],
    passed: checks.filter((check) => check.ok).length,
    total: checks.length,
    failures: checks.filter((check) => !check.ok),
  };
}

function print(result: Awaited<ReturnType<typeof evalCase>>): void {
  const { passed, total, tokens } = result;
  console.log(
    `${result.model}  ${result.caseId}: ${passed}/${total} (${Math.round((passed / total) * 100)}%)` +
      ` in ${(result.durationMs / 1000).toFixed(1)} s, ${result.pageCount} pages,` +
      ` ${tokens.input} tokens in, ${tokens.output} out`,
  );
  for (const { field, expected, actual } of result.failures)
    console.log(
      `    ${field}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  if (result.warnings.length > 0) console.log(`    warnings: ${result.warnings.join(" | ")}`);
}

describe("the prior-year eval", () => {
  const { models, tier, caseFilter, outDir } = evalOptions<PriorYearOptions>();
  const { cases, missing } = loadPriorYearCases({ caseFilter, tier });
  const results: Awaited<ReturnType<typeof evalCase>>[] = [];
  let disconnect: (() => Promise<void>) | undefined;

  before(async () => {
    if (cases.length === 0) throw new Error("No filed return matches.");
    if (missing.length > 0) console.log(`Not on this computer, so left out: ${missing.join(", ")}`);
    await openApp();
    mkdirSync(outDir, { recursive: true });
  });
  afterEach(() => disconnect?.());

  for (const model of models)
    it(`${model.label} reads each return`, async () => {
      disconnect = await connect(model);
      for (const testCase of cases) {
        const result = await evalCase(model, testCase);
        print(result);
        results.push(result);
        writeFileSync(join(outDir, "results.json"), JSON.stringify(results, null, 2));
      }
      console.log(`Results: ${join(outDir, "results.json")}`);
    });
});
