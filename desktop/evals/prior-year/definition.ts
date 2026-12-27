/* "How well Cade reads a filed return": last year's return, as a person adds it. */
import { PDFDocument } from "@cantoo/pdf-lib";
import { evaluateScenario, priorYearWorkpaper } from "@openreturn/engine";
import type { TaxFactRow } from "@openreturn/engine/facts";
import { readReturnPdf, type FiledReturnReading } from "../../src/core/filedReturn";
import type { EvalCase, EvalDefinition } from "../types";
import { evalFile } from "../types";
import { PRIOR_YEAR_CASES, type PriorYearEvalCase } from "./cases";
import { scoreCase } from "./score";

const FILING = { id: "eval", taxYear: 2025 };

/* Null when a file of the return is not on this computer. */
async function pdfOf(paths: string[]): Promise<Uint8Array | null> {
  const files = await Promise.all(paths.map(evalFile));
  const found = files.filter((file) => file !== null);
  if (found.length < files.length) return null;
  if (found.length === 1) return found[0];
  const merged = await PDFDocument.create();
  for (const file of found) {
    const source = await PDFDocument.load(file);
    for (const page of await merged.copyPages(source, source.getPageIndices()))
      merged.addPage(page);
  }
  return merged.save({ objectsPerTick: Infinity });
}

/* What the engine takes from the reading for the return of the next year. */
function workpaperOf(reading: FiledReturnReading) {
  const facts = reading.facts.map((fact, index): TaxFactRow => ({
    ...fact,
    id: String(index),
    userId: "eval",
    taxYear: FILING.taxYear,
    createdAt: "2026-01-01T00:00:00Z",
  }));
  return priorYearWorkpaper(evaluateScenario({ filing: FILING, facts, decisions: [] }));
}

const caseOf = (one: PriorYearEvalCase, bytes: Uint8Array): EvalCase => ({
  id: one.id,
  name: one.id,
  async run({ kernel, model }) {
    const started = Date.now();
    const reading = await readReturnPdf({ kernel, model, bytes, filename: `${one.id}.pdf` });
    const workpaper = workpaperOf(reading);
    const derived = new Map(workpaper.derivedFacts.map((item) => [item.key, item.value]));
    const checks = scoreCase(one, reading.facts, derived, reading.formsDetected);
    const wrong = checks.filter((check) => !check.ok);
    const warnings = [...reading.warnings, ...workpaper.warnings];
    return {
      id: one.id,
      name: `${one.id} · ${reading.pageCount} pages · ${checks.length - wrong.length} of ${checks.length} lines`,
      share: (checks.length - wrong.length) / checks.length,
      seconds: (Date.now() - started) / 1000,
      wrong: wrong.map(({ field, expected, actual }) => ({ field, expected, got: actual })),
      note: warnings.length > 0 ? warnings.join(" ") : undefined,
      detail: { formsDetected: reading.formsDetected, tokens: reading.tokens },
    };
  },
});

export const priorYearEval: EvalDefinition = {
  id: "prior-year",
  title: "Reading a filed return",
  about:
    "The app gets last year's return and records its lines. The score is the share of the checked lines that are right, with the amounts that carry over to the next year.",
  scopes: {
    short: "Two short made-up returns, about 1 minute",
    full: "Up to six returns, two of them published scans of 34 and 113 pages, about 4 minutes",
  },
  async load({ scope, filter }) {
    const wanted = PRIOR_YEAR_CASES.filter((one) =>
      filter ? one.id.includes(filter) : scope === "full" || one.tier === "smoke",
    );
    const files = await Promise.all(wanted.map((one) => pdfOf(one.pdfPaths)));
    /* A scan that nobody downloaded is left out (fixtures/ says where each is from). */
    return wanted.flatMap((one, index) => {
      const bytes = files[index];
      return bytes ? [caseOf(one, bytes)] : [];
    });
  },
};
