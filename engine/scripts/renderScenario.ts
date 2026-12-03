/* --golden overwrites the scenario's golden PDFs. Run it only after the output is verified. */

import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { ENGINE_ROOT } from "../paths.js";
import { loadFromFixtures, type Catalog } from "../src/catalog.js";
import { evaluateAllForms } from "../src/engine.js";
import { probeDecisions, withFormsFiledByTheirLines } from "../src/filesWhenItsLines.js";
import { resolveFilingInfo } from "../src/filingInfo.js";
import type { FormSpec } from "../src/formSpec.js";
import { getFormSpec } from "../src/registry.js";
import { fillFromCatalog } from "../src/render/fillFromCatalog.js";
import { renderFormCopies } from "../src/render/renderCopies.js";
import {
  makeDecisionsView,
  makeFactsView,
  type AnyFormField,
  type DerivationContext,
  type EvaluatedForm,
} from "../src/types.js";
import { blankPdfPath, catalogPath } from "../tests/helpers/formPaths.js";
import { scenarioPdfName } from "../tests/helpers/scenarioPdfName.js";
import { loadScenario, scenarioFolder } from "../tests/scenarios/index.js";
import type { Scenario } from "../tests/types.js";

function buildContext(scenario: Scenario, added: readonly string[]): DerivationContext {
  return {
    taxYear: scenario.taxYear,
    facts: makeFactsView(scenario.facts),
    decisions: makeDecisionsView(scenario.decisions),
    filingInfo: resolveFilingInfo({
      facts: scenario.facts.map((fact) => ({
        key: fact.key,
        value: fact.value,
        category: fact.category,
      })),
      decisions: [
        ...scenario.decisions.map((decision) => ({
          decisionKey: decision.decisionKey,
          decision: decision.decision,
        })),
        ...probeDecisions(added),
      ],
    }),
  };
}

/* Unflattened copy 0 only: the test runner reads each widget back from the AcroForm. */
async function renderGolden(
  form: EvaluatedForm<AnyFormField>,
  catalog: Catalog,
  blankPdfBytes: Buffer,
): Promise<{ pdfBytes: Buffer; warnings: string[]; copies: number }> {
  const { pdfBytes, warnings } = await fillFromCatalog({
    blankPdfBytes,
    form,
    catalog,
    flatten: false,
  });
  return { pdfBytes, warnings, copies: 1 };
}

/* The scenario's forms; as evaluateForms does, a listed form that files by its own lines adds a pass. */
function evaluateListed(scenario: Scenario, specs: readonly FormSpec[], catalog: Catalog) {
  return withFormsFiledByTheirLines(
    (added) => {
      const ctx = buildContext(scenario, added);
      const pass = evaluateAllForms(
        scenario.forms.map((form) => form.formId),
        ctx,
        catalog,
      );
      return { ...pass, ctx, filingInfo: ctx.filingInfo! };
    },
    catalog,
    specs,
  );
}

async function main() {
  const { values } = parseArgs({
    options: { scenario: { type: "string" }, golden: { type: "boolean" } },
    strict: true,
  });
  const name = values.scenario;
  if (!name) {
    throw new Error("usage: tsx scripts/renderScenario.ts --scenario=<name>");
  }

  const scenario = await loadScenario(name);

  const specs = scenario.forms.map((sf) => getFormSpec(sf.formId));

  /* Register every form's bindings before evaluation (side effects). */
  for (const spec of specs) spec.register?.();

  const catalog = await loadFromFixtures(specs.map(catalogPath));

  const { forms, passes, ctx } = evaluateListed(scenario, specs, catalog);

  console.log(
    `Rendering ${scenario.forms.length} form(s) for scenario "${scenario.name}" (engine converged in ${passes} pass${passes === 1 ? "" : "es"}):\n`,
  );

  const docsDir = resolve(ENGINE_ROOT, `tests/scenarios/${scenarioFolder(name)}/docs`);

  for (const spec of specs) {
    const evaluated = forms.get(spec.formId);
    if (!evaluated) {
      console.log(`  ✗ ${spec.formId} — no evaluation result`);
      continue;
    }

    const blankPdfBytes = await readFile(
      blankPdfPath({ relativeDir: spec.relativeDir, taxYear: scenario.taxYear }),
    );
    const { pdfBytes, warnings, copies } = values.golden
      ? await renderGolden(evaluated, catalog, blankPdfBytes)
      : await renderFormCopies({ spec, form: evaluated, ctx, catalog, blankPdfBytes, forms });

    const outName = scenarioPdfName(
      scenario.name,
      spec.formId,
      values.golden ? "Golden" : "rendered",
    );
    const outPath = resolve(docsDir, outName);
    await writeFile(outPath, pdfBytes);

    const filled = evaluated.fields.filter((field) => field.result.ok).length;
    const total = evaluated.fields.length;
    console.log(
      `  ✓ ${spec.formId.padEnd(14)} → ${outName}  (${filled}/${total} fields filled${copies > 1 ? `, ${copies} copies` : ""}${warnings.length ? `, ${warnings.length} warning(s)` : ""})`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
