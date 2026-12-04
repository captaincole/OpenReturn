/*
 * Schedule 1-A on a whole return: who files, the answers it waits for, the
 * cases that exclude each other on one return (a car loan deduction that is
 * not phased out, more than one tipped employer, line 2a) and the line that
 * takes its total (Form 1040 line 13b). The synthetic luan scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessQualifiedTipsFactKey,
  makeCarLoanFactKey,
  makeEmployeeQualifiedTipsFactKey,
  makeNonemployeeQualifiedOvertimeFactKey,
  makeW2FactKey,
  PUERTO_RICO_RESIDENCE_KEY,
  SPOUSE_KEYS,
  type PuertoRicoResidenceFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { delphineScenario } from "../../../scenarios/synthetic/delphine/index.js";
import { luanScenario as base } from "../../../scenarios/synthetic/luan/index.js";

const FORM = "schedule-1-a";
const ADDITIONAL_KEYS = [
  ".qualified_tips",
  ".qualified_overtime",
  "car_loan.",
  PUERTO_RICO_RESIDENCE_KEY,
];
const isAdditional = (fact: TaxFactRow) => ADDITIONAL_KEYS.some((part) => fact.key.includes(part));
const template = base.facts[0]!;

const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withStatus = (status: string): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== "decisions.scope.filing_status"),
  decision("decisions.scope.filing_status", status),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-1-a-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found !== undefined && !found.ok && found.unsupported === true;
  };
  const missing = form(FORM)?.missingInputs ?? [];
  return { files, value, isGap, missing, pending: pendingInputs(result) };
}

/* Mireille's W-2 at a lower pay: MAGI between $200,000 and $250,000. */
function withSpouseWages(box1: number): TaxFactRow[] {
  return base.facts.map((fact) =>
    fact.key === makeW2FactKey("sierra-basin")
      ? { ...fact, value: { ...(fact.value as W2FactValue), box1, box5: box1 } }
      : fact,
  );
}

describe("the luan return", () => {
  const run = evaluate(base.facts);

  it("files Schedule 1-A and Form 1040 line 13b takes line 38", () => {
    expect(run.files(FORM)).toBe(true);
    expect(run.value(FORM, "1.line.38_total_additional_deductions")).toBe(35150);
    expect(run.value("form-1040", "line.13b")).toBe(35150);
  });

  it("line 38 adds lines 13, 21, 30 and 37", () => {
    const parts = [
      "0.line.13_qualified_tips_deduction",
      "0.line.21_qualified_overtime_deduction",
      "1.line.30_car_loan_interest_deduction",
      "1.line.37_enhanced_senior_deduction",
    ].map((id) => run.value(FORM, id) as number);
    expect(parts).toEqual([23700, 11450, 0, 0]);
  });

  it("waits for nothing", () => {
    expect(run.missing).toEqual([]);
    expect(run.pending.pendingFacts).toEqual([]);
  });
});

describe("a car loan deduction under the full phase-out (MAGI $221,205, joint)", () => {
  const run = evaluate(withSpouseWages(120000));

  it("Part IV: 22 steps of $200 over $200,000; line 30 is $558", () => {
    expect(run.value(FORM, "0.line.3_modified_agi")).toBe(221205);
    expect(run.value(FORM, "1.line.27_magi_over_threshold")).toBe(21205);
    expect(run.value(FORM, "1.line.28_thousands_over_threshold")).toBe(22);
    expect(run.value(FORM, "1.line.29_car_interest_phaseout")).toBe(4400);
    expect(run.value(FORM, "1.line.30_car_loan_interest_deduction")).toBe(558);
  });

  it("Part II under $300,000: line 10 below zero, lines 11 and 12 blank, line 13 is line 7", () => {
    expect(run.value(FORM, "0.line.10_tips_magi_excess")).toBe(-78795);
    expect(run.value(FORM, "0.line.11_tips_excess_thousands")).toBeUndefined();
    expect(run.value(FORM, "0.line.12_tips_phaseout_reduction")).toBeUndefined();
    expect(run.value(FORM, "0.line.13_qualified_tips_deduction")).toBe(25000);
    expect(run.value(FORM, "0.line.21_qualified_overtime_deduction")).toBe(12750);
  });

  it("Part V: $6,000 less 6% of $71,205 for the spouse", () => {
    expect(run.value(FORM, "1.line.35_senior_amount_per_person")).toBe(1728);
    expect(run.value(FORM, "1.line.36b_senior_deduction_spouse")).toBe(1728);
    expect(run.value(FORM, "1.line.38_total_additional_deductions")).toBe(
      25000 + 12750 + 558 + 1728,
    );
  });
});

describe("who files and what it waits for", () => {
  const without = base.facts.filter((fact) => !isAdditional(fact));

  it("with no Schedule 1-A answers, the senior spouse files it and Part II waits for the tips answer", () => {
    const run = evaluate(without);
    expect(run.files(FORM)).toBe(true);
    expect(run.missing).toContain(makeEmployeeQualifiedTipsFactKey("truckee-lantern"));
    expect(run.value(FORM, "0.line.4a_tips_form_w2_box_7")).toBeUndefined();
    expect(run.value(FORM, "1.line.38_total_additional_deductions")).toBeUndefined();
    expect(run.value("form-1040", "line.14")).toBeUndefined();
  });

  it("delphine (single, W-2 tips, no answer, no senior): asks whether Schedule 1-A files; line 14 stays", () => {
    const run = evaluate(delphineScenario.facts, delphineScenario.decisions);
    expect(run.files(FORM)).toBeUndefined();
    expect(run.pending.pendingDecisions).toContain("decisions.scope.must_file_schedule_1_a");
    expect(run.value("form-1040", "line.13b")).toBeUndefined();
    expect(run.isGap("form-1040", "line.13b")).toBe(false);
    expect(run.value("form-1040", "line.14")).toBe(15750);
  });

  it("an explicit no decides it", () => {
    const decisions = [
      ...delphineScenario.decisions,
      decision("decisions.scope.must_file_schedule_1_a", false),
    ];
    expect(evaluate(delphineScenario.facts, decisions).files(FORM)).toBe(false);
  });

  it("a stated qualified tip files it for a filer under 1961's cutoff", () => {
    const answer = factRow("wages", makeEmployeeQualifiedTipsFactKey("silver-sage"), {
      reportedTips: 9400,
      form4137Tips: 12650.4,
    });
    const run = evaluate([...delphineScenario.facts, answer], delphineScenario.decisions);
    expect(run.files(FORM)).toBe(true);
    expect(run.missing).toEqual([
      makeEmployeeQualifiedTipsFactKey("desert-bloom"),
      makeEmployeeQualifiedTipsFactKey("copper-canyon"),
    ]);
  });

  it("a car loan alone files it, on any filing status", () => {
    const loan = base.facts.filter((fact) => fact.key === makeCarLoanFactKey("pickup"));
    const run = evaluate([...delphineScenario.facts, ...loan], delphineScenario.decisions);
    expect(run.files(FORM)).toBe(true);
    expect(run.value(FORM, "1.line.26_car_interest_threshold")).toBe(100000);
    expect(run.value(FORM, "1.line.30_car_loan_interest_deduction")).toBe(3120);
  });

  it("a loan that does not meet the requirements is left out", () => {
    const loan = factRow("other", makeCarLoanFactKey("used"), {
      owner: "taxpayer",
      vin: "7ZZUS00X0SR000001",
      meetsRequirements: false,
      interestPaid: 900,
    });
    const run = evaluate([...without, loan]);
    expect(run.value(FORM, "1.line.22a_vehicle_vin_col_i")).toBeUndefined();
  });
});

describe("married filing separately (part-ii::b01, part-iii::b01)", () => {
  const run = evaluate(base.facts, withStatus("married_filing_separately"));

  it("Parts II, III and V are blank; Part IV uses the $100,000 threshold", () => {
    expect(run.value(FORM, "0.line.13_qualified_tips_deduction")).toBeUndefined();
    expect(run.value(FORM, "0.line.21_qualified_overtime_deduction")).toBeUndefined();
    expect(run.value(FORM, "1.line.37_enhanced_senior_deduction")).toBeUndefined();
    expect(run.value(FORM, "1.line.26_car_interest_threshold")).toBe(100000);
  });
});

describe("the valid SSN of the person who received the tips or overtime", () => {
  it("a missing spouse SSN holds Part III and names the key", () => {
    const facts = base.facts.filter((fact) => fact.key !== SPOUSE_KEYS.ssn);
    const run = evaluate(facts);
    expect(run.value(FORM, "0.line.14a_overtime_form_w2_box_1")).toBeUndefined();
    expect(run.missing).toContain(SPOUSE_KEYS.ssn);
  });
});

describe("more than one tipped employer, and line 14b", () => {
  it("lines 4a and 4b are -0- and line 4c adds each employer's greater column", () => {
    const second = [
      factRow("wages", makeW2FactKey("depot"), {
        owner: "taxpayer",
        employerName: "Depot Grill",
        employerEin: "00-0001143",
        box1: 8000,
        box2: 400,
        box7: 2100,
      }),
      factRow("wages", makeEmployeeQualifiedTipsFactKey("depot"), { reportedTips: 2100 }),
    ];
    const run = evaluate([...base.facts, ...second]);
    expect(run.value(FORM, "0.line.4a_tips_form_w2_box_7")).toBe(0);
    expect(run.value(FORM, "0.line.4b_tips_form_4137")).toBe(0);
    // Truckee Lantern's column (c), $23,980.50, plus Depot Grill's column (b), $2,100, rounded once.
    expect(run.value(FORM, "0.line.4c_employee_qualified_tips")).toBe(26081);
  });

  it("a payor's qualified overtime goes on line 14b and adds on line 14c", () => {
    const payor = factRow("self_employment", makeNonemployeeQualifiedOvertimeFactKey("staffing"), {
      owner: "spouse",
      payerName: "Washoe Shift Staffing",
      overtime: { method: "premium", flsaPremium: 1250.5 },
    });
    const run = evaluate([...base.facts, payor]);
    expect(run.value(FORM, "0.line.14b_overtime_form_1099")).toBe(1251);
    expect(run.value(FORM, "0.line.14c_total_qualified_overtime")).toBe(14001);
  });

  it("business tips for a business with no Schedule C fact wait for it", () => {
    const tips = factRow("self_employment", makeBusinessQualifiedTipsFactKey("missing"), {
      tipsOnForms1099: 500,
      otherAllocableDeductions: 0,
    });
    const run = evaluate([...base.facts, tips]);
    expect(run.missing).toContain("business.missing");
    expect(run.value(FORM, "0.line.5_business_qualified_tips")).toBeUndefined();
  });
});

describe("line 2a and more than two vehicle loans", () => {
  it("excluded Puerto Rico income adds to line 3 (part-i::b01)", () => {
    const answer = factRow("foreign", PUERTO_RICO_RESIDENCE_KEY, {
      excludedIncome: 12000.4,
      excludedGrossIncome: 12000.4,
      socialSecurityTaxWithheld: 0,
      medicareTaxWithheld: 0,
    } satisfies PuertoRicoResidenceFactValue);
    const run = evaluate([...base.facts, answer]);
    expect(run.value(FORM, "0.line.2a_puerto_rico_excluded_income")).toBe(12000);
    expect(run.value(FORM, "0.line.2e_total_excluded_income")).toBe(12000);
    expect(run.value(FORM, "0.line.3_modified_agi")).toBe(313605 + 12000);
  });

  it("a residence fact with no excluded income: lines 2a and 3 wait, and Schedule 1-A asks for it", () => {
    const answer = factRow("foreign", PUERTO_RICO_RESIDENCE_KEY, { excludedGrossIncome: 0 });
    const run = evaluate([...base.facts, answer]);
    expect(run.missing).toContain(PUERTO_RICO_RESIDENCE_KEY);
    expect(run.value(FORM, "0.line.3_modified_agi")).toBeUndefined();
  });

  it("a third VIN goes on a statement: lines 23, 30 and 38 are gaps, not a dropped deduction", () => {
    const third = factRow("other", makeCarLoanFactKey("van"), {
      owner: "spouse",
      vin: "7ZZVN44M6SR000555",
      meetsRequirements: true,
      interestPaid: 800,
    });
    const run = evaluate([...base.facts, third]);
    expect(run.value(FORM, "1.line.22a_vehicle_vin_col_i")).toBe("7ZZLH25T8SR000417");
    expect(run.isGap(FORM, "1.line.23_total_car_loan_interest")).toBe(true);
    expect(run.isGap(FORM, "1.line.30_car_loan_interest_deduction")).toBe(true);
    expect(run.isGap(FORM, "1.line.38_total_additional_deductions")).toBe(true);
  });
});
