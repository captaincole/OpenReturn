/*
 * What each California sweep needs: the modules compiled to JavaScript, the 2025 scenarios as whole
 * returns, and readers of their facts, decisions and lines. A reader refuses a field id that is in no
 * catalog.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import filingInfoMod from "../../../../engine/src/filingInfo.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { hasField, num, type SweepTracker } from "../../scripts/sweepHelpers.js";

const { resolveFilingInfo } =
  filingInfoMod as typeof import("../../../../engine/src/filingInfo.js");
const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

export type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
export type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;
export type Fields = Record<string, unknown>;

const TAX_YEAR = 2025;

/* === The compiled modules === */

const here = dirname(fileURLToPath(import.meta.url));

/* The Dafny runtime and the named modules. Dafny doubles each underscore of a name. */
export function loadModules(names: string[]): Record<string, any> {
  const bundle = readFileSync(resolve(here, "../../generated/CaChecker.js"), "utf8");
  const wanted = ["_dafny", "BigNumber", "TaxCore", ...names].join(", ");
  return vm.runInNewContext(`${bundle}\n;({ ${wanted} })`, {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  });
}

const STATUS_NAMES: Record<string, string> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

export type StatusName = keyof typeof STATUS_NAMES;

export function dafnyStatus(dafny: Record<string, any>, status: string): unknown {
  const name = STATUS_NAMES[status];
  if (name === undefined) throw new Error(`"${status}" is not a filing status`);
  return dafny.TaxCore.FilingStatus[`create_${name}`]();
}

/* A whole number as Dafny holds it. Any other value passes unchanged. */
export function toDafny(dafny: Record<string, any>, value: unknown): unknown {
  if (typeof value !== "number") return value;
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole number`);
  return new dafny.BigNumber(value);
}

export interface Violation {
  clause: string;
  expected: number;
  actual: number;
}

export function violationsOf(found: { length: number; [index: number]: any }): Violation[] {
  return Array.from({ length: found.length }, (_unused, index) => ({
    clause: found[index].dtor_clause.toVerbatimString(false),
    expected: found[index].dtor_expected.toNumber(),
    actual: found[index].dtor_actual.toNumber(),
  }));
}

export const describeViolation = ({ clause, expected, actual }: Violation): string =>
  `${clause}: law ${expected}, return ${actual}`;

/* === A scenario's facts and decisions === */

export const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;

export const decisionOf = (scenario: Scenario, key: string): unknown =>
  scenario.decisions.find((decision) => decision.decisionKey === key)?.decision;

/* The California status: a registered domestic partner states one that differs from the federal one. */
export const californiaStatus = (scenario: Scenario): string =>
  String(
    factValue(scenario, "filing_status.california") ??
      decisionOf(scenario, "decisions.scope.filing_status"),
  );

/* === A figured return === */

export function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
}

/* The lines of a form that files; a form that does not file has none. */
export function linesOf(result: Evaluated, formId: string): Fields {
  if (!files(result, formId)) return {};
  const fields = result.forms.get(formId)?.fields ?? [];
  return Object.fromEntries(
    fields.flatMap((field) => (field.result?.ok ? [[field.fieldId, field.result.value]] : [])),
  );
}

export const line = (result: Evaluated, formId: string, suffix: string): number =>
  num(linesOf(result, formId), `${formId}.${suffix}`);

type MustFile = Record<string, { value?: unknown }> | undefined;
const formsToFile = (mustFile: MustFile): string[] =>
  Object.entries(mustFile ?? {})
    .filter(([, resolution]) => resolution.value === true)
    .map(([formId]) => formId);

/* The forms that a scenario locks, and the ones that its facts and decisions make it file. */
function formsOf(scenario: Scenario): string[] {
  const { mustFile } = resolveFilingInfo({ facts: scenario.facts, decisions: scenario.decisions });
  return [...new Set([...scenario.forms.map(({ formId }) => formId), ...formsToFile(mustFile)])];
}

/* The figured return with every form that it must file, also a form that files by its own lines. */
export async function wholeReturn(scenario: Scenario): Promise<Evaluated> {
  const formIds = formsOf(scenario);
  const first = await evaluateScenarioForms(scenario, formIds);
  const more = formsToFile(first.filingInfo.mustFile).filter((formId) => !formIds.includes(formId));
  return more.length === 0 ? first : evaluateScenarioForms(scenario, [...formIds, ...more]);
}

/*
 * The key lines that are blank on a form that files, with the gap or the missing answers that the
 * engine reports. `reason` is undefined when it reports neither: the sweep must fail then.
 */
export function blankLines(
  result: Evaluated,
  formId: string,
  keyLines: string[],
): { blank: string[]; reason: string | undefined } {
  const lines = linesOf(result, formId);
  const blank = keyLines.filter((fieldId) => !hasField(lines, fieldId));
  const form = result.forms.get(formId);
  for (const field of form?.fields ?? []) {
    const found = field.result as
      { ok: boolean; unsupported?: boolean; behindGap?: unknown; reason?: string } | undefined;
    if (!blank.includes(field.fieldId) || found === undefined || found.ok) continue;
    if (found.unsupported === true || found.behindGap !== undefined)
      return { blank, reason: `engine gap at ${field.fieldId}: ${found.reason ?? "no reason"}` };
  }
  const missing = form?.missingInputs ?? [];
  return {
    blank,
    reason: missing.length > 0 ? `the engine waits for ${missing.join(", ")}` : undefined,
  };
}

/*
 * Runs `check` on each 2025 scenario whose return can hold one of the forms, and returns how many
 * scenarios there are. An error in a check is a failure of that scenario.
 */
export async function forEachReturn(
  formIds: string[],
  tracker: SweepTracker,
  leftOut: string[],
  check: (scenario: Scenario, result: Evaluated) => void,
): Promise<number> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  for (const scenario of scenarios) {
    if (!formsOf(scenario).some((formId) => formIds.includes(formId))) continue;
    if (scenario.skip) {
      leftOut.push(`${scenario.name}: the scenario is marked skip`);
      continue;
    }
    try {
      check(scenario, await wholeReturn(scenario));
    } catch (error) {
      tracker.recordFail(`${scenario.name}: ${String(error)}`);
    }
  }
  return scenarios.length;
}

export async function scenarioNamed(name: string): Promise<Scenario> {
  const found = (await loadScenarios()).find((scenario) => scenario.name === name);
  if (found === undefined) throw new Error(`no scenario is named ${name}`);
  return found;
}
