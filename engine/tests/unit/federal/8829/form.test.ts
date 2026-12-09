/*
 * Form 8829 on a whole return: the deduction choice, a casualty loss, a home
 * first used in 2025, the daycare special computation and who files. The
 * synthetic berisha scenario (an owner who takes the standard deduction) is the base.
 */

import { describe, expect, it } from "vitest";
import type { BusinessFactValue, HomeOfficeAnswers } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { berishaScenario as base } from "../../../scenarios/synthetic/berisha/index.js";

const ITEMIZE = "decisions.itemize_vs_standard";
const BUSINESS_KEY = "business.primrose-lane-daycare";

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

const baseBusiness = base.facts.find((fact) => fact.key === BUSINESS_KEY)!
  .value as BusinessFactValue;

/* The base facts with the home office changed. */
function withOffice(change: Partial<HomeOfficeAnswers> | undefined): TaxFactRow[] {
  const homeOfficeActual = change && { ...baseBusiness.homeOfficeActual!, ...change };
  return base.facts.map((fact) =>
    fact.key === BUSINESS_KEY ? { ...fact, value: { ...baseBusiness, homeOfficeActual } } : fact,
  );
}

const withChoice = (choice: string | undefined): AIDecisionRow[] =>
  base.decisions
    .filter((each) => each.decisionKey !== ITEMIZE || choice !== undefined)
    .map((each) => (each.decisionKey === ITEMIZE ? { ...each, decision: choice } : each));

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8829-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { field, value, files, missing };
}

describe("Form 8829 and the deduction choice", () => {
  it("the base: the standard deduction, Schedule C line 30 is line 36", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-8829", "0.line.36_allowable_expenses")).toBe(8350);
    expect(run.value("schedule-c", "0.line.30")).toBe(8350);
    expect(run.missing("form-8829")).toEqual([]);
  });

  it("waits for the choice, and lists it, while it is open", () => {
    const run = evaluate(base.facts, withChoice(undefined));
    expect(run.missing("form-8829")).toContain(ITEMIZE);
    expect(run.missing("schedule-c")).toContain(ITEMIZE);
    expect(run.value("form-8829", "0.line.36_allowable_expenses")).toBeUndefined();
    expect(run.value("schedule-c", "0.line.30")).toBeUndefined();
  });

  it("an itemizer's owned home is a gap on Form 8829 and Schedule C line 30", () => {
    const run = evaluate(base.facts, withChoice("itemized"));
    expect(isGap(run.field("form-8829", "0.line.10_mortgage_interest_col_b"))).toBe(true);
    expect(isGap(run.field("form-8829", "0.line.36_allowable_expenses"))).toBe(true);
    expect(isGap(run.field("schedule-c", "0.line.30"))).toBe(true);
  });

  it("the standard deduction with Schedule A filed for California is a gap", () => {
    const itemize = base.decisions.find((each) => each.decisionKey === ITEMIZE)!;
    const scheduleA: AIDecisionRow = {
      ...itemize,
      id: "must-file-schedule-a",
      decisionKey: "decisions.scope.must_file_schedule_a",
      decision: true,
    };
    const run = evaluate(base.facts, [...base.decisions, scheduleA]);
    expect(isGap(run.field("form-8829", "0.line.16_excess_mortgage_interest_col_b"))).toBe(true);
    expect(isGap(run.field("form-8829", "0.line.36_allowable_expenses"))).toBe(true);
    expect(isGap(run.field("schedule-c", "0.line.30"))).toBe(true);
  });

  it("an owner with no mortgage interest and no taxes does not wait on the choice", () => {
    const facts = withOffice({ mortgageInterest: 0, realEstateTaxes: 0 });
    const run = evaluate(facts, withChoice("itemized"));
    expect(run.value("form-8829", "0.line.16_excess_mortgage_interest_col_b")).toBeUndefined();
    expect(run.value("form-8829", "0.line.24_indirect_operating_share")).toBe(1445);
    expect(isGap(run.field("form-8829", "0.line.36_allowable_expenses"))).toBe(false);
  });
});

describe("Form 8829 on the return", () => {
  it("an owner's open answer waits, with the business listed", () => {
    const run = evaluate(withOffice({ realEstateTaxes: undefined }));
    expect(run.missing("form-8829")).toContain(BUSINESS_KEY);
    expect(run.value("form-8829", "0.line.17_excess_real_estate_taxes_col_b")).toBeUndefined();
  });

  it("an owner with homeDepreciation: null leaves Part III blank and carries line 36 to Schedule C", () => {
    const run = evaluate(withOffice({ homeDepreciation: null }));
    expect(run.missing("form-8829")).toEqual([]);
    expect(run.value("form-8829", "0.line.30_home_depreciation")).toBeUndefined();
    expect(run.value("form-8829", "0.line.37_home_basis_or_fmv")).toBeUndefined();
    expect(run.value("form-8829", "0.line.42_depreciation_allowable")).toBeUndefined();
    // Line 27 ($5,567) + line 31 carryover ($2,100), under the $8,350 line 8 limit.
    expect(run.value("form-8829", "0.line.36_allowable_expenses")).toBe(7667);
    expect(run.value("schedule-c", "0.line.30")).toBe(7667);
  });

  it("a casualty loss: line 29 is figured, line 35 is a gap (Form 4684 Section B)", () => {
    const run = evaluate(
      withOffice({ casualty: { indirect: 10000, federallyDeclaredDisaster: false } }),
    );
    // 10,000 × 18.77% = 1,877; line 28 is 2,783.
    expect(run.value("form-8829", "0.line.29_excess_casualty_losses")).toBe(1877);
    expect(run.value("form-8829", "0.line.33_allowable_casualty_depreciation")).toBe(2783);
    expect(isGap(run.field("form-8829", "0.line.35_casualty_loss_portion"))).toBe(true);
    expect(run.value("form-8829", "0.line.36_allowable_expenses")).toBe(8350 - 1877);
    expect(run.value("schedule-c", "0.line.30")).toBe(8350 - 1877);
  });

  it("a home first used in 2025: line 42 is a gap (Form 4562 line 19j), line 30 is figured", () => {
    const run = evaluate(
      withOffice({
        homeDepreciation: {
          basisOrValue: 310000,
          landValue: 70000,
          firstUsedYear: 2025,
          firstUsedMonth: 2,
        },
      }),
    );
    expect(run.value("form-8829", "0.line.41_depreciation_percentage")).toBe("2.247");
    expect(isGap(run.field("form-8829", "0.line.42_depreciation_allowable"))).toBe(true);
    // 45,048 × 2.247% = 1,012.23.
    expect(run.value("form-8829", "0.line.30_home_depreciation")).toBe(1012);
  });

  it("the daycare special computation is a gap on lines 4 to 7", () => {
    const run = evaluate(
      withOffice({ daycare: { hoursUsed: 2990, someAreaUsedExclusively: true } }),
    );
    expect(isGap(run.field("form-8829", "0.line.6_daycare_decimal"))).toBe(true);
    expect(isGap(run.field("form-8829", "0.line.7_business_percentage"))).toBe(true);
    expect(run.value("form-8829", "0.line.3_business_percentage")).toBe("55.00");
  });

  it("without a daycare, line 7 is line 3 and lines 4 to 6 are blank", () => {
    const run = evaluate(withOffice({ daycare: undefined }));
    expect(run.value("form-8829", "0.line.7_business_percentage")).toBe("55.00");
    expect(run.value("form-8829", "0.line.4_daycare_hours_used")).toBeUndefined();
    expect(run.value("form-8829", "0.line.6_daycare_decimal")).toBeUndefined();
  });

  it("without a home office, Form 8829 does not file and Schedule C line 30 is blank", () => {
    const run = evaluate(withOffice(undefined));
    expect(run.files("form-8829")).toBe(false);
    expect(run.value("schedule-c", "0.line.30")).toBeUndefined();
  });
});
