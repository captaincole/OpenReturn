/*
 * Law audit findings schedule-h-F2, F3, F4 and schedule-2-F4, on the whole
 * return (alex's facts plus household employees). Sources: the Schedule H face,
 * lines A to C (irs-1040sh-face-2025::sec::face-header::b01, b02), line 1
 * (irs-1040sh-inst-2025::sec::line-1::b01), line 26 and line 27
 * (::line-26::b01, ::line-27::b01), and Schedule 2 line 21
 * (irs-1040s2-face-2025::sec::face-part-ii-2::b02).
 */

import { describe, expect, it } from "vitest";
import {
  HOUSEHOLD_EMPLOYMENT_KEYS,
  makeHouseholdEmployeeFactKey,
  makeHouseholdFutaEmployeeFactKey,
  makeStateUnemploymentFactKey,
  type StateUnemploymentFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario } from "../../../scenarios/alex/index.js";

const row = (key: string, value: unknown): TaxFactRow =>
  ({ key, category: "household_employment", value, sourceNote: "test" }) as TaxFactRow;
const futa = (slug: string, cashWages: number) =>
  row(makeHouseholdFutaEmployeeFactKey(slug), {
    employeeName: slug,
    cashWages,
    familyMemberExempt: false,
  });
const texas: StateUnemploymentFactValue = {
  state: "TX",
  taxableWages: 3000,
  experienceRate: { rate: 0.027, from: "2025-01-01", to: "2025-12-31" },
  contributionsPaid: 81,
};
const answers = [
  row(HOUSEHOLD_EMPLOYMENT_KEYS.stateContributionsPaidOnTime, true),
  row(HOUSEHOLD_EMPLOYMENT_KEYS.futaWagesAllStateTaxable, true),
  row(makeStateUnemploymentFactKey("texas"), texas),
];

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-h-law-audit", taxYear: alexScenario.taxYear },
    facts: [...alexScenario.facts, ...extra],
    decisions: alexScenario.decisions,
    authEmail: null,
  });
  const value = (fieldId: string) => {
    const formId = fieldId.slice(0, fieldId.indexOf("."));
    const field = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    return field?.result.ok ? field.result.value : undefined;
  };
  return { value, forms: result.forms };
}

const base = evaluate([]);

describe("line C: two sitters paid $1,500 each in one quarter, no W-2", () => {
  const lineC = evaluate([
    row(HOUSEHOLD_EMPLOYMENT_KEYS.paid1000InAQuarter, true),
    futa("sitter-one", 1500),
    futa("sitter-two", 1500),
    ...answers,
  ]);

  it("schedule-h-F2: lines A and B are No and line C is Yes", () => {
    expect(lineC.value("schedule-h.0.line.A_no")).toBe(true);
    expect(lineC.value("schedule-h.0.line.B_no")).toBe(true);
    expect(lineC.value("schedule-h.0.line.C_yes")).toBe(true);
  });

  it("schedule-h-F4 and schedule-2-F4: the $18 FUTA tax reaches Schedule 2 line 9 and Form 1040 line 24", () => {
    // 3,000 x 0.6% = 18 (Section A: Texas, contributions paid on time).
    expect(lineC.value("schedule-h.1.line.26")).toBe(18);
    expect(lineC.value("schedule-2.0.line.9_household_employment_taxes")).toBe(18);
    expect(lineC.value("schedule-2.1.line.21_total_other_taxes")).toBe(18);
    const before = base.value("form-1040.line.24") as number;
    expect(lineC.value("form-1040.line.24")).toBe(before + 18);
  });
});

describe("schedule-h-F3: line 1 takes only the first $176,100 of an employee's wages", () => {
  it("caps a $200,000 box 3 at $176,100; line 2 is 12.4% of it", () => {
    const { value } = evaluate([
      row(makeHouseholdEmployeeFactKey("manager"), {
        employeeName: "Estate Manager",
        employerEin: "00-0000000",
        box3: 200000,
        box5: 200000,
      }),
      row(HOUSEHOLD_EMPLOYMENT_KEYS.paid1000InAQuarter, false),
    ]);
    expect(value("schedule-h.0.line.1")).toBe(176100);
    expect(value("schedule-h.0.line.2")).toBe(21836);
  });
});
