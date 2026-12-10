/// <reference types="vite/client" />
import { readdirSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { evaluateScenario, pendingInputs } from "../../src";
import { isK1FactKey } from "../../src/facts";
import type { AIDecisionRow, TaxFactRow } from "../../src/facts/rows";
import { decisionsWithPreparerStyle } from "../helpers/preparer";
import { sampledScenariosByKey } from "../helpers/sharedAnswers";
import { loadPrivateScenarios, loadScenarios } from "../scenarios/index";
import type { Scenario } from "../types";

/*
 * The check evaluates a whole return once for each answer it removes, so it is
 * the slowest test of the engine. This file holds the cases and the list of
 * optional inputs. The files requiredInputs.part<n>.test.ts each run one share
 * of the scenarios, because vitest runs files side by side and the tests of
 * one file one after another.
 *
 * The everyday run (`npm run test:integration`, the commit hook) removes an
 * answer that many scenarios share (the name, the filing status) from a fixed
 * sample of scenarios only, and every other answer from every scenario that
 * has it (tests/helpers/sharedAnswers.ts). The full run (`npm run test:inputs`,
 * REQUIRED_INPUTS_FULL=1) removes every answer from every scenario; it must
 * pass before a pull request merges.
 *
 * On a failure, add a missingInputs entry in the form's resolver, or list the
 * input in the form's file of optionalInputs/ with the reason it is optional.
 * Document facts are skipped: the scope decisions cover whether they exist.
 * A business fact (Schedule C), a dependent fact and a rental property fact
 * (Schedule E) are skipped too: each is the whole business, person or property,
 * and whether one exists is Cade's question. A Schedule K-1 is a document; its
 * holding fact (the owner's answers) is not, so dropping it must be reported.
 */
/*
 * Each form keeps its optional inputs in its own file of optionalInputs/
 * (federal-<short>.ts, ca-<short>.ts; general.ts for an input of no single form),
 * so a pull request for a form edits no list here. Vite collects the files.
 */
const OPTIONAL_FILES = import.meta.glob<{ OPTIONAL: Array<[RegExp, string]> }>(
  "./optionalInputs/*.ts",
  { eager: true },
);
const OPTIONAL: Array<[RegExp, string]> = Object.values(OPTIONAL_FILES).flatMap(
  (file) => file.OPTIONAL,
);

const isDocument = (key: string) =>
  /^(employer|account|payer|employee|vendor|business|dependent|rental\.property|marketplace|lender)\./.test(
    key,
  ) || isK1FactKey(key);
const isOptional = (key: string) => OPTIONAL.some(([pattern]) => pattern.test(key));

interface Outcome {
  values: Map<string, string>;
  pending: Set<string>;
}

function evaluate(
  baseScenario: Scenario,
  facts: TaxFactRow[],
  decisions: AIDecisionRow[],
): Outcome {
  const scenario = evaluateScenario({
    filing: { id: baseScenario.name, taxYear: baseScenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const values = new Map<string, string>();
  for (const [formId, form] of scenario.forms) {
    values.set(`${formId}.mustFile`, JSON.stringify(form.mustFile.ok && form.mustFile.value));
    if (!form.mustFile.ok || !form.mustFile.value) continue;
    for (const field of form.fields) {
      values.set(field.fieldId, field.result.ok ? JSON.stringify(field.result.value) : "(blank)");
    }
  }
  const { pendingDecisions, pendingFacts } = pendingInputs(scenario);
  return { values, pending: new Set([...pendingDecisions, ...pendingFacts]) };
}

function unreported(base: Outcome, dropped: Outcome, removedKey: string): string[] {
  if ([...dropped.pending].some((key) => !base.pending.has(key))) return [];
  /*
   * An answer that is stated in part is pending before it is removed (a
   * partnership's statements with no balance sheet). The return still asks
   * for it after the removal, so the removal is reported.
   */
  if (dropped.pending.has(removedKey)) return [];
  const ids = new Set([...base.values.keys(), ...dropped.values.keys()]);
  return [...ids]
    .filter((id) => base.values.get(id) !== dropped.values.get(id))
    .map((id) => `${id}: ${base.values.get(id)} → ${dropped.values.get(id)}`);
}

/* The number of requiredInputs.part<n>.test.ts files. */
export const PARTS = 4;

const ALL_SCENARIOS = await loadScenarios();

/* Scenario i goes to part i mod PARTS, so each part gets old and new scenarios alike. */
const scenariosOfPart = (part: number): Scenario[] =>
  ALL_SCENARIOS.filter((_, index) => index % PARTS === part - 1);

/*
 * Each case runs synchronously and vitest chains them with microtasks, so the
 * file can hold the worker's event loop past its 60-second RPC timeout on a
 * busy machine. Yield to the event loop before each case.
 */
/* The keys of the answers the check can remove from a scenario. */
function removableKeys(scenario: Scenario): string[] {
  return [
    ...decisionsWithPreparerStyle(scenario).map((decision) => decision.decisionKey),
    ...scenario.facts.map((fact) => fact.key).filter((key) => !isDocument(key)),
  ].filter((key) => !isOptional(key));
}

/* Scenarios with one filing status and the same state return are one kind. */
function kindOf(scenario: Scenario): string {
  const decisionOf = (key: string) =>
    JSON.stringify(scenario.decisions.find((row) => row.decisionKey === key)?.decision ?? null);
  return `${decisionOf("decisions.scope.filing_status")} ${decisionOf("decisions.scope.must_file_ca_540")}`;
}

const SAMPLES = sampledScenariosByKey(
  ALL_SCENARIOS.map((scenario) => ({
    name: scenario.name,
    keys: removableKeys(scenario),
    group: kindOf(scenario),
    size: scenario.facts.length,
  })),
);

/* Read at call time, so the script's env var decides each run. */
const fullRun = (): boolean => process.env.REQUIRED_INPUTS_FULL === "1";

const isChecked = (scenario: Scenario, key: string): boolean =>
  fullRun() || (SAMPLES.get(key)?.has(scenario.name) ?? true);

export function registerRequiredInputsForScenarios(
  scenarios: readonly Scenario[],
  opts: { alwaysFull?: boolean } = {},
): void {
  beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

  const checkAll = opts.alwaysFull === true;
  const withCases = scenarios.filter((scenario) =>
    removableKeys(scenario).some((key) => checkAll || isChecked(scenario, key)),
  );

  describe.each(withCases)("required inputs: $name", (scenario) => {
    const decisions = decisionsWithPreparerStyle(scenario);
    /*
     * Evaluated on first use inside a test, not while the suite is collected:
     * one long synchronous collection of every scenario holds the worker past
     * vitest's RPC timeout on a busy machine.
     */
    let baseOutcome: Outcome | undefined;
    const base = (): Outcome => (baseOutcome ??= evaluate(scenario, scenario.facts, decisions));
    const answers = [
      ...decisions.map((decision) => ({
        key: decision.decisionKey,
        drop: () =>
          evaluate(
            scenario,
            scenario.facts,
            decisions.filter((other) => other !== decision),
          ),
      })),
      ...scenario.facts
        .filter((fact) => !isDocument(fact.key))
        .map((fact) => ({
          key: fact.key,
          drop: () =>
            evaluate(
              scenario,
              scenario.facts.filter((other) => other !== fact),
              decisions,
            ),
        })),
    ].filter((input) => !isOptional(input.key) && (checkAll || isChecked(scenario, input.key)));

    it.each(answers)("missing $key is reported", ({ key, drop }) => {
      expect(unreported(base(), drop(), key).slice(0, 3)).toEqual([]);
    });
  });
}

export function registerRequiredInputsPart(part: number): void {
  registerRequiredInputsForScenarios(scenariosOfPart(part));
}

export async function registerPrivateRequiredInputs(): Promise<void> {
  const scenarios = await loadPrivateScenarios();
  const hasCases = scenarios.some((scenario) =>
    removableKeys(scenario).some((key) => fullRun() || isChecked(scenario, key)),
  );
  if (scenarios.length === 0 || !hasCases) {
    it("skips when no private scenario inputs are selected for this run", () => {
      expect(Array.isArray(scenarios)).toBe(true);
    });
    return;
  }
  registerRequiredInputsForScenarios(scenarios, { alwaysFull: fullRun() });
}

it("reads the optional inputs from the files of optionalInputs/", () => {
  expect(Object.keys(OPTIONAL_FILES).length).toBeGreaterThan(0);
  expect(OPTIONAL.length).toBeGreaterThan(0);
});

it("has one requiredInputs.part<n>.test.ts file for each part, so no scenario is left out", () => {
  const files = readdirSync(import.meta.dirname).filter(
    (name) => name.startsWith("requiredInputs.part") && name.endsWith(".test.ts"),
  );
  const expected = Array.from({ length: PARTS }, (_, i) => `requiredInputs.part${i + 1}.test.ts`);
  expect(files.sort()).toEqual(expected);
});
