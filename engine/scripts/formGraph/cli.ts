/*
 * Writes docs/form-graph.md and web/data/form-graph.json: which form reads which form,
 * and which fields no scenario has checked. `npm run form-graph` runs it.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { ENGINE_ROOT, engineSrcDir } from "../../paths.js";
import { loadFromFixtures, type Catalog } from "../../src/catalog.js";
import { bindingKind } from "../../src/engine.js";
import { FORMS, registerAllForms } from "../../src/registry.js";
import { evaluateScenarioForms } from "../../tests/golden/runScenario.js";
import { catalogPath, catalogTaxYear } from "../../tests/helpers/formPaths.js";
import { loadPrivateScenarios, loadScenarios } from "../../tests/scenarios/index.js";
import type { Scenario } from "../../tests/types.js";
import { jurisdictionOf } from "../coverage/report.js";
import { FORM_LISTS, formNameKey, tier1Folders, tier1Lacking } from "../formLists/index.js";
import {
  buildFormGraph,
  summarizePrivateRuns,
  type CodeRead,
  type FormGraph,
  type FormInput,
  type MissingFormInput,
  type PrivateVerifiedSummary,
  type ScenarioRun,
} from "./graph.js";
import { MISSING_FORMS, missingFormId, namesOf, NOT_RETURN_FORMS } from "./missingForms.js";
import { renderFormGraph } from "./render.js";
import { sectionOf } from "./sections.js";

const REPORT_PATH = resolve(ENGINE_ROOT, "../docs/form-graph.md");
/* In the web app: its Form graph page draws the graph from this file. */
const JSON_PATH = resolve(ENGINE_ROOT, "../web/data/form-graph.json");
/* Aggregated private verified coverage (no taxpayer names or return values). */
const PRIVATE_VERIFIED_PATH = resolve(ENGINE_ROOT, "scripts/formGraph/privateVerified.json");

function formInputs(catalog: Catalog): FormInput[] {
  const tier1 = tier1Folders(FORM_LISTS);
  return FORMS.map((spec) => ({
    formId: spec.formId,
    displayName: spec.displayName,
    jurisdiction: jurisdictionOf(spec.relativeDir, catalogTaxYear(spec)).name,
    ...sectionOf(spec.formId),
    tier1: tier1.includes(spec.relativeDir),
    fields: catalog.getFields(spec.formId).map((field) => ({
      fieldId: field.fieldId,
      label: field.label,
      kind: bindingKind(field.fieldId),
    })),
  }));
}

async function runScenario(scenario: Scenario): Promise<ScenarioRun> {
  const { forms } = await evaluateScenarioForms(scenario);
  return {
    name: scenario.name,
    hasAnswerKey: scenario.verification !== "unverified",
    formIds: scenario.forms.map((form) => form.formId),
    fields: [...forms.values()].flatMap((form) =>
      form.fields.map((field) => ({
        fieldId: field.fieldId,
        hasValue: field.result.ok,
        reads: field.reads ?? [],
        unsupportedReason:
          !field.result.ok && field.result.unsupported ? field.result.reason : undefined,
      })),
    ),
  };
}

/* The text of every .ts file in a form's folder, without its generated field list. */
function formCode(relativeDir: string): string {
  const dir = resolve(engineSrcDir, relativeDir);
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts") && !file.endsWith("types.ts"))
    .map((file) => readFileSync(join(dir, file), "utf8"))
    .join("\n");
}

/* A read of another form names the field's full id as a string. */
function codeReads(forms: FormInput[]): CodeRead[] {
  return FORMS.flatMap((spec) => {
    const code = formCode(spec.relativeDir);
    return forms
      .filter((form) => form.formId !== spec.formId && code.includes(`"${form.formId}.`))
      .flatMap((form) => form.fields)
      .filter((field) => code.includes(`"${field.fieldId}"`))
      .map((field) => ({ readerFormId: spec.formId, fieldId: field.fieldId }));
  });
}

/* The forms the engine lacks carry the tax year of the forms it has. */
function missingFormInputs(forms: FormInput[]): MissingFormInput[] {
  const taxYear = Math.max(...FORMS.map(catalogTaxYear));
  const have = new Set(forms.map((form) => form.formId));
  return MISSING_FORMS.map((form) => {
    const formId = missingFormId(form);
    if (have.has(formId)) throw new Error(`missingForms.ts lists ${form.name}: the engine has it.`);
    const tier1Keys = tier1Lacking(FORM_LISTS, form.jurisdiction).map((listed) =>
      formNameKey(listed.name),
    );
    return {
      formId,
      displayName: form.name,
      about: form.about,
      jurisdiction: jurisdictionOf(form.jurisdiction, taxYear).name,
      section: form.section,
      tier1: tier1Keys.includes(formNameKey(form.name)),
      names: namesOf(form),
    };
  });
}

/* A tier 1 form that the engine lacks must be a node, so missingForms.ts must list it. */
function tier1FormsNotListed(): string[] {
  return FORM_LISTS.flatMap((list) => {
    const listed = MISSING_FORMS.filter((form) => form.jurisdiction === list.jurisdiction).map(
      (form) => formNameKey(form.name),
    );
    return tier1Lacking(FORM_LISTS, list.jurisdiction)
      .filter((form) => !listed.includes(formNameKey(form.name)))
      .map((form) => form.name);
  });
}

/* One form, edge or field on each line, so a change shows as a short diff. */
function graphJson(graph: FormGraph): string {
  const rows = (items: unknown[]): string =>
    `[\n${items.map((item) => JSON.stringify(item)).join(",\n")}\n]`;
  return [
    `{"scenarios":${graph.scenarios}`,
    `"forms":${rows(graph.forms)}`,
    `"edges":${rows(graph.edges)}`,
    `"fields":${rows(graph.fields)}`,
    `"missing":${rows(graph.missing)}`,
    `"unclassified":${rows(graph.unclassified)}`,
    `"loops":${rows(graph.loops)}}\n`,
  ].join(",\n");
}

async function main() {
  registerAllForms();
  const notListed = tier1FormsNotListed();
  if (notListed.length > 0) {
    throw new Error(`Add these tier 1 forms to missingForms.ts: ${notListed.join(", ")}.`);
  }
  /* Each form's own catalog.json: a form with no code yet is not in the engine's built catalog. */
  const catalog = await loadFromFixtures(FORMS.map(catalogPath));
  const forms = formInputs(catalog);
  const scenarios = (await loadScenarios()).filter((scenario) => !scenario.skip);
  const runs: ScenarioRun[] = [];
  for (const scenario of scenarios) runs.push(await runScenario(scenario));

  let privateVerified: PrivateVerifiedSummary | undefined;
  const privateScenarios = (await loadPrivateScenarios()).filter((scenario) => !scenario.skip);
  if (privateScenarios.length > 0) {
    const privateRuns: ScenarioRun[] = [];
    for (const scenario of privateScenarios) privateRuns.push(await runScenario(scenario));
    privateVerified = summarizePrivateRuns(privateRuns);
    await writeFile(PRIVATE_VERIFIED_PATH, `${JSON.stringify(privateVerified, null, 2)}\n`);
  } else if (existsSync(PRIVATE_VERIFIED_PATH)) {
    privateVerified = JSON.parse(
      readFileSync(PRIVATE_VERIFIED_PATH, "utf8"),
    ) as PrivateVerifiedSummary;
  }

  const graph = buildFormGraph({
    forms,
    runs,
    privateVerified,
    codeReads: codeReads(forms),
    missingForms: missingFormInputs(forms),
    otherNames: NOT_RETURN_FORMS,
  });
  await writeFile(REPORT_PATH, renderFormGraph(graph));
  await writeFile(JSON_PATH, graphJson(graph));
  console.log(
    `Wrote ${relative(process.cwd(), REPORT_PATH)} and ${relative(process.cwd(), JSON_PATH)}`,
  );
  if (graph.loops.length > 0) {
    console.error(`${graph.loops.length} field loop(s): see the Loops section.`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
