/*
 * Schedule E Part IV (REMIC residual interests) on a whole return: lines 38 and
 * 39, line 41 and Schedule 1 line 5, and the excess inclusion floor on Form 1040
 * line 15 and Form 6251 line 4 (irs-1040se-inst-2025::sec::part-iv-2::b01,
 * irs-6251-inst-2025::sec::special-rule-for-holders-of-a-residual-interest-in-a::b01).
 * The synthetic corele scenario is the base.
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  isRemicResidualInterestFactKey,
  makeRemicResidualInterestFactKey,
  type RemicResidualInterestFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { coreleScenario as base } from "../../../scenarios/synthetic/corele/index.js";

beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const otherFacts = base.facts.filter((fact) => !isRemicResidualInterestFactKey(fact.key));
const template = base.facts.find((fact) => isRemicResidualInterestFactKey(fact.key))!;
const baseValue = template.value as RemicResidualInterestFactValue;

const remic = (slug: string, value: Partial<RemicResidualInterestFactValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeRemicResidualInterestFactKey(slug),
  value: { ...baseValue, ...value },
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-e-part-iv-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "schedule-e") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "schedule-e") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const LINE_38 = [
  "1.line.38_col_a_name",
  "1.line.38_col_b_ein",
  "1.line.38_col_c_excess_inclusion",
  "1.line.38_col_d_taxable_income",
  "1.line.38_col_e_schedules_q_income",
];

describe("Schedule E Part IV, one REMIC (corele)", () => {
  const run = evaluate(base.facts);

  it("files Schedule E for a REMIC residual interest, with nothing pending", () => {
    expect(run.files("schedule-e")).toBe(true);
    expect(run.pending).toEqual([]);
  });

  it("copies the year's Schedule Q totals to line 38, rounded", () => {
    expect(run.value("1.line.38_col_a_name")).toBe("Heartland Residential REMIC Trust 2019-R");
    expect(run.value("1.line.38_col_b_ein")).toBe("00-0003816");
    expect(run.value("1.line.38_col_c_excess_inclusion")).toBe(8813);
    expect(run.value("1.line.38_col_d_taxable_income")).toBe(9040);
    expect(run.value("1.line.38_col_e_schedules_q_income")).toBe(297);
  });

  it("line 39 combines columns (d) and (e) only, and reaches line 41 and Schedule 1 line 5", () => {
    expect(run.value("1.line.39_remic_income_combined")).toBe(9040 + 297);
    expect(run.value("1.line.41_total_income_or_loss")).toBe(9337);
    expect(run.value("0.line.5", "schedule-1")).toBe(9337);
  });

  it("the excess inclusion is larger than taxable income would be, so it is line 15", () => {
    // 22,337 − 15,750 = 6,587 < 8,813.
    expect(run.value("line.11b", "form-1040")).toBe(22337);
    expect(run.value("line.15", "form-1040")).toBe(8813);
  });

  it("Part I and lines 40 and 43 stay blank", () => {
    expect(run.value("0.line.26_total_income_or_loss")).toBeUndefined();
    expect(run.value("1.line.40_net_farm_rental_income")).toBeUndefined();
    expect(run.value("1.line.43_real_estate_professional_reconciliation")).toBeUndefined();
  });
});

describe("Schedule E Part IV, other cases", () => {
  it("no REMIC fact: no Schedule E, and line 15 is the ordinary amount", () => {
    const run = evaluate(otherFacts);
    expect(run.files("schedule-e")).toBe(false);
    expect(run.value("line.15", "form-1040")).toBe(0);
  });

  it("an excess inclusion below taxable income leaves line 15 alone", () => {
    const run = evaluate([...otherFacts, remic("r", { excessInclusion: 2000 })]);
    expect(run.value("1.line.38_col_c_excess_inclusion")).toBe(2000);
    expect(run.value("line.15", "form-1040")).toBe(6587);
  });

  it("an excess inclusion of 0 prints 0 and sets no floor", () => {
    const run = evaluate([...otherFacts, remic("r", { excessInclusion: 0 })]);
    expect(run.value("1.line.38_col_c_excess_inclusion")).toBe(0);
    expect(run.value("line.15", "form-1040")).toBe(6587);
  });

  it("a net loss in column (d) is negative on lines 39, 41 and Schedule 1 line 5", () => {
    const run = evaluate([
      ...otherFacts,
      remic("r", { taxableIncomeOrNetLoss: -1500.4, excessInclusion: 0 }),
    ]);
    expect(run.value("1.line.38_col_d_taxable_income")).toBe(-1500);
    expect(run.value("1.line.39_remic_income_combined")).toBe(-1500 + 297);
    expect(run.value("1.line.41_total_income_or_loss")).toBe(-1203);
    expect(run.value("0.line.5", "schedule-1")).toBe(-1203);
  });

  it("two REMICs: line 38 needs a continuation sheet; line 39 and the floor take both", () => {
    const run = evaluate([
      ...otherFacts,
      remic("r"),
      remic("s", { excessInclusion: 1000.4, taxableIncomeOrNetLoss: 2500, line3bIncome: 0 }),
    ]);
    for (const id of LINE_38) expect(run.field(id)).toMatchObject(UNSUPPORTED);
    expect(run.value("1.line.39_remic_income_combined")).toBe(9337 + 2500);
    expect(run.value("1.line.41_total_income_or_loss")).toBe(11837);
    // Floor 8,813 + 1,000 = 9,813; otherwise 24,837 − 15,750 = 9,087.
    expect(run.value("line.15", "form-1040")).toBe(9813);
  });

  it("an unstated excess inclusion waits on the fact; line 15 waits with it", () => {
    const value: Partial<RemicResidualInterestFactValue> = { ...baseValue };
    delete value.excessInclusion;
    const run = evaluate([...otherFacts, { ...template, value }]);
    expect(run.pending).toContain(template.key);
    expect(run.value("1.line.38_col_c_excess_inclusion")).toBeUndefined();
    expect(run.value("1.line.39_remic_income_combined")).toBe(9337);
    expect(run.value("line.15", "form-1040")).toBeUndefined();
  });

  it("an unstated column (d) leaves lines 39 and 41 blank and waits on the fact", () => {
    const value: Partial<RemicResidualInterestFactValue> = { ...baseValue };
    delete value.taxableIncomeOrNetLoss;
    const run = evaluate([...otherFacts, { ...template, value }]);
    expect(run.pending).toContain(template.key);
    expect(run.value("1.line.39_remic_income_combined")).toBeUndefined();
    expect(run.value("1.line.41_total_income_or_loss")).toBeUndefined();
  });

  it("a spouse's REMIC is not on a single return", () => {
    const run = evaluate([...otherFacts, remic("r", { owner: "spouse" })]);
    expect(run.files("schedule-e")).toBe(false);
  });

  it("an explicit decision not to file Schedule E drops the floor too", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_schedule_e", false));
    expect(run.files("schedule-e")).toBe(false);
    // AGI is the W-2 alone, 13,000, below the 15,750 standard deduction.
    expect(run.value("line.15", "form-1040")).toBe(0);
  });

  it("Form 6251 line 4 is never less than column (c)", () => {
    const decisions = withDecision("decisions.scope.must_file_6251", true);
    const high = evaluate([...otherFacts, remic("r", { excessInclusion: 30000 })], decisions);
    expect(high.value("0.line.4_alternative_minimum_taxable_income", "form-6251")).toBe(30000);
    const low = evaluate(base.facts, decisions);
    // Line 1b 6,587 + line 2a 15,750 = 22,337 > 8,813.
    expect(low.value("0.line.4_alternative_minimum_taxable_income", "form-6251")).toBe(22337);
  });
});
