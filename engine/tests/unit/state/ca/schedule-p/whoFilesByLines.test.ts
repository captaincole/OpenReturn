/*
 * Who files Schedule P (540) by its own lines
 * (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01): "You owe AMT", a
 * credit "reported in Part III, Section A1" (the child and dependent care
 * credit, code 232, ::credit-table::b01), line 7 to 13 negative with AMT
 * without them, or line 21 over line 22 with an adjustment on line 4 or 7 to
 * 13l. Law audit schedule-p-F1 and schedule-p-F2. The returns start from
 * kairen (a single standard-deduction filer with a California NOL) with no
 * stated adjustment and no credit, and from ottilie (FTB 3506).
 */

import { describe, expect, it } from "vitest";
import {
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_KEYS,
  CA_HOUSEHOLD_CREDITS_KEY,
  CA_NOL_KEYS,
  makeCaRepealedCreditCarryoverFactKey,
  makeW2FactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { kairenScenario as kairen } from "../../../../scenarios/synthetic/kairen/index.js";
import { ottilieScenario as ottilie } from "../../../../scenarios/synthetic/ottilie/index.js";
import type { Scenario } from "../../../../types.js";

const W2 = makeW2FactKey("capitol-valley");

/* A fact row of the scenario's taxpayer. */
const factRow = (
  scenario: Scenario,
  key: string,
  value: unknown,
  category = "other",
): TaxFactRow => ({
  ...scenario.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The facts with each key in `overrides` replaced or added; null drops the key. */
function withFacts(
  scenario: Scenario,
  facts: TaxFactRow[],
  overrides: Record<string, unknown>,
): TaxFactRow[] {
  const kept = facts.filter((fact) => !(fact.key in overrides));
  const added = Object.entries(overrides)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => {
      const category = facts.find((fact) => fact.key === key)?.category;
      return factRow(scenario, key, value, category);
    });
  return [...kept, ...added];
}

const mustFileP = (scenario: Scenario, decision: boolean): AIDecisionRow =>
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key: "decisions.scope.must_file_schedule_p",
    decision,
    rationale: "test",
  });

function evaluate(scenario: Scenario, facts: TaxFactRow[], extra: AIDecisionRow[] = []) {
  const result = evaluateScenario({
    filing: { id: "schedule-p-who-files", taxYear: scenario.taxYear },
    facts,
    decisions: [...scenario.decisions, ...extra],
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const { pendingFacts, pendingDecisions } = pendingInputs(result);
  return {
    files,
    value,
    line: (id: string) => value("schedule-p", id),
    pending: [...pendingFacts, ...pendingDecisions],
  };
}

/* kairen with no stated Part I answer and no Part III credit fact. */
const bare = withFacts(kairen, kairen.facts, {
  ...Object.fromEntries(Object.values(CA_AMT_ADJUSTMENT_KEYS).map((key) => [key, null])),
  [CA_AMT_KEYS.amtiExclusion]: null,
  [CA_HOUSEHOLD_CREDITS_KEY]: null,
  [makeCaRepealedCreditCarryoverFactKey("180")]: null,
  [makeCaRepealedCreditCarryoverFactKey("181")]: null,
});
const wages = kairen.facts.find((fact) => fact.key === W2)!.value as Record<string, unknown>;

/*
 * The second example of schedule-p-F2: a standard-deduction filer whose
 * California NOL deduction (Schedule CA line 9b1, FTB 3805V) takes most of her
 * regular tax. $120,000 of wages and a $100,000 NOL carryover; her AMT NOL
 * carryover, refigured with AMT amounts, is $20,000.
 */
const bigNol = withFacts(kairen, bare, {
  [W2]: { ...wages, box1: 120000, box16: 120000 },
  [CA_NOL_KEYS.priorYearCarryovers]: [
    { yearOfLoss: 2022, type: "GEN", initialLoss: 150000, carryoverFrom2024: 100000 },
  ],
  [CA_AMT_KEYS.nolCarryover]: 20000,
});

describe("Schedule P (540) files when line 26 shows AMT (schedule-p-F2)", () => {
  it("files for a standard-deduction filer whose NOL deduction leaves AMT, and Form 540 line 61 takes it", () => {
    const run = evaluate(kairen, bigNol);
    expect(run.files("schedule-p")).toBe(true);
    // Line 19: 23,587 taxable income + 5,706 standard deduction + 100,000 NOL deduction.
    expect(run.line("1.line.19_combine_lines_14_through_18")).toBe(129293);
    expect(run.line("0.line.16_nol_deductions")).toBe(100000);
    expect(run.line("1.line.20_amt_nol_deduction")).toBe(20000);
    expect(run.line("1.line.21_alternative_minimum_taxable_income")).toBe(109293);
    // (109,293 − 92,749) × 7% = 1,158; less the regular tax of 361 (Form 540 line 31).
    expect(run.line("1.line.24_tentative_minimum_tax")).toBe(1158);
    expect(run.line("1.line.26_alternative_minimum_tax")).toBe(797);
    expect(run.value("form-540", "line.61_alternative_minimum_tax")).toBe(797);
  });

  it("files and asks for the AMT NOL carryover when it is not stated (line 20 waits)", () => {
    const run = evaluate(kairen, withFacts(kairen, bigNol, { [CA_AMT_KEYS.nolCarryover]: null }));
    expect(run.files("schedule-p")).toBe(true);
    expect(run.line("1.line.21_alternative_minimum_taxable_income")).toBeUndefined();
    expect(run.pending).toContain(CA_AMT_KEYS.nolCarryover);
  });

  it("follows an explicit false decision", () => {
    expect(evaluate(kairen, bigNol, [mustFileP(kairen, false)]).files("schedule-p")).toBe(false);
  });

  it("leaves an ordinary return as it was: no Schedule P and no new question", () => {
    const run = evaluate(kairen, bare);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.pending).not.toContain(CA_AMT_KEYS.nolCarryover);
    expect(run.value("form-540", "line.61_alternative_minimum_tax")).toBeUndefined();
  });
});

describe("line 21 over line 22 with an adjustment on line 4 or 7 to 13l", () => {
  it("files with no AMT when a stated adjustment puts line 21 over the exemption", () => {
    const run = evaluate(kairen, [
      ...bare,
      factRow(kairen, CA_AMT_ADJUSTMENT_KEYS.depletion, 40000),
    ]);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.line("0.line.13b_depletion")).toBe(40000);
    expect(run.line("1.line.26_alternative_minimum_tax")).toBe(0);
    const line21 = run.line("1.line.21_alternative_minimum_taxable_income") as number;
    expect(line21).toBeGreaterThan(run.line("1.line.22_exemption_amount") as number);
  });

  it("does not file when the adjustment leaves line 21 under line 22", () => {
    const run = evaluate(kairen, [
      ...bare,
      factRow(kairen, CA_AMT_ADJUSTMENT_KEYS.depletion, 2400),
    ]);
    expect(run.files("schedule-p")).toBe(false);
  });
});

describe("a Section A1 credit files Schedule P (540) (schedule-p-F1)", () => {
  it("files with the child and dependent care credit, and Form 540 line 40 is line 5 column (b)", () => {
    const run = evaluate(ottilie, ottilie.facts);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.line("1.part3.5_child_dependent_care_credit_col_a")).toBe(258);
    expect(run.line("1.part3.5_child_dependent_care_credit_col_b")).toBe(258);
    expect(run.value("form-540", "line.40_child_dependent_care_credit")).toBe(258);
    expect(run.pending).toEqual([]);
  });

  it("limits the credit to the tax over the tentative minimum tax", () => {
    // A $40,000 depletion adjustment: AMTI over the $123,667 joint exemption.
    const facts = [...ottilie.facts, factRow(ottilie, CA_AMT_ADJUSTMENT_KEYS.depletion, 40000)];
    const run = evaluate(ottilie, facts);
    const excess = run.line("1.part3.3_excess_tax_offset_by_credits_col_c") as number;
    expect(excess).toBeLessThan(258);
    expect(run.line("1.part3.5_child_dependent_care_credit_col_b")).toBe(excess);
    expect(run.value("form-540", "line.40_child_dependent_care_credit")).toBe(excess);
  });
});
