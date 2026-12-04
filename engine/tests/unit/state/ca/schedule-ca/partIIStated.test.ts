/*
 * Schedule CA (540) Part II: line 4 column C (state/ca/schedule-ca/partIIStated.ts,
 * decision schedule-ca-1), the stated column B and C amounts, and lines 19,
 * 20 and 27. The base is the synthetic taxpayer jisao: Part II line 18 is
 * 34,521 and Form 540 line 18 is 35,690.
 */

import { describe, expect, it } from "vitest";
import {
  CA_MISC_DEDUCTION_KEYS,
  CA_SCHEDULE_CA_LINE_27_KEY,
  caScheduleCaAdditionKey,
  caScheduleCaSubtractionKey,
} from "../../../../../src/facts/index.js";
import {
  medicalColumnC,
  partIIStatedBindings,
} from "../../../../../src/state/ca/schedule-ca/partIIStated.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { ottilieScenario } from "../../../../scenarios/synthetic/ottilie/index.js";
import { jisao, run, stated, withFacts } from "./helpers.js";

const LINE_18 = "schedule-ca.5.page2.total_itemized_18_combined";
const FORM_540_LINE_18 = "form-540.line.18_deductions";

describe("line 4 column C (decision schedule-ca-1)", () => {
  it("adds the HSA-paid expenses to line 1 and takes the floor once (the decision's example)", () => {
    const input = {
      federalExpenses: 2000,
      employeeHealthInsurance: 0,
      hsaPaidExpenses: 3000,
      floor: 4000,
      federalDeduction: 0,
    };
    expect(medicalColumnC(input)).toBe(1000);
  });

  it("is all of the HSA expenses when line 1 is already over the floor", () => {
    const input = {
      federalExpenses: 10000,
      employeeHealthInsurance: 0,
      hsaPaidExpenses: 3000,
      floor: 4000,
      federalDeduction: 6000,
    };
    expect(medicalColumnC(input)).toBe(3000);
  });

  it("adds a California employee's self-employed health insurance the same way", () => {
    const input = {
      federalExpenses: 1000,
      employeeHealthInsurance: 5000,
      hsaPaidExpenses: 0,
      floor: 4000,
      federalDeduction: 0,
    };
    expect(medicalColumnC(input)).toBe(2000);
  });

  it("is blank when nothing moves or the total stays under the floor", () => {
    const base = { federalExpenses: 1000, floor: 4000, federalDeduction: 0 };
    expect(medicalColumnC({ ...base, employeeHealthInsurance: 0, hsaPaidExpenses: 0 })).toBe(
      undefined,
    );
    expect(medicalColumnC({ ...base, employeeHealthInsurance: 0, hsaPaidExpenses: 2000 })).toBe(
      undefined,
    );
  });

  it("jisao: $14,000 + $2,400 less the $12,979 floor is $3,421, $2,400 over the federal $1,021", () => {
    const { value } = run(jisao.facts);
    expect(value("schedule-ca.4.page2.medical_line4_federal")).toBe(1021);
    expect(value("schedule-ca.4.page2.medical_line4_additions")).toBe(2400);
  });
});

describe("Part II stated amounts reach line 18", () => {
  const additions = ["p2_6", "p2_8b", "p2_8c", "p2_13", "p2_15", "p2_16"] as const;
  for (const line of additions) {
    it(`line ${line.slice(3)}, column C`, () => {
      const key = caScheduleCaAdditionKey(line);
      const without = jisao.facts.filter((fact) => fact.key !== key);
      const base = run(without).value(LINE_18);
      expect(run([...without, stated(key, 100)]).value(LINE_18)).toBe(Number(base) + 100);
    });
  }

  it("column B takes out the stated part, never more than column A", () => {
    const facts = withFacts(jisao.facts, [
      stated(caScheduleCaSubtractionKey("p2_13"), 250),
      stated(caScheduleCaSubtractionKey("p2_16"), 5000),
    ]);
    const { value } = run(facts);
    expect(value("schedule-ca.5.page2.charity_13_subtractions")).toBe(250);
    expect(value("schedule-ca.5.page2.charity_14_subtractions")).toBe(250);
    // Line 16 column A is $800: the stated $5,000 stops there.
    expect(value("schedule-ca.5.page2.other_deductions_16_subtractions")).toBe(800);
    expect(value(LINE_18)).toBe(34521 - 250 - (800 - 300));
  });

  it("a column B amount on a line with no column A prints nothing", () => {
    const facts = withFacts(jisao.facts, [stated(caScheduleCaSubtractionKey("p2_15"), 400)]);
    expect(run(facts).value("schedule-ca.5.page2.casualty_15_subtractions")).toBeUndefined();
  });
});

describe("Schedule P (540) line 3 adds back line 6 column C (decision schedule-ca-2)", () => {
  const SCHEDULE_P_LINE_3 = "schedule-p.0.line.3_personal_real_property_taxes";
  const AMTI = "schedule-p.1.line.21_alternative_minimum_taxable_income";
  const foreignTax = caScheduleCaAdditionKey("p2_6");
  /*
   * jisao owes no AMT and has no adjustment on Part I line 4 or 7 to 13l, so
   * Schedule P (540) does not file; the decision completes it to show line 3.
   */
  const completed = [
    ...jisao.decisions,
    decisionRow({
      userId: jisao.userId,
      taxYear: jisao.taxYear,
      key: "decisions.scope.must_file_schedule_p",
      decision: true,
      rationale: "test",
    }),
  ];

  it("jisao: $8,400 of Alameda property tax plus $1,100 of foreign property tax is 9,500", () => {
    const { value } = run(jisao.facts, completed);
    expect(value("schedule-ca.4.page2.taxes_6_additions")).toBe(1100);
    expect(value(SCHEDULE_P_LINE_3)).toBe(9500);
    expect(value(AMTI)).toBe(159470);
  });

  it("without a column C amount, line 3 is lines 5b, 5c and 6 column A less column B", () => {
    // Taxable income rises by the $1,100 California no longer deducts; the AMTI stays the same.
    const { value } = run(
      jisao.facts.filter((fact) => fact.key !== foreignTax),
      completed,
    );
    expect(value(SCHEDULE_P_LINE_3)).toBe(8400);
    expect(value("schedule-p.0.line.15_taxable_income")).toBe(148160 + 1100);
    expect(value(AMTI)).toBe(159470);
  });
});

describe("lines 19, 20 and 27", () => {
  it("jisao: 2,600 + 450 + 1,200 = 4,250 less 2% of $173,050 (3,461) is 789; line 27 adds 380", () => {
    const { value } = run(jisao.facts);
    expect(value("schedule-ca.5.page2.job_expenses_22_total")).toBe(4250);
    expect(value("schedule-ca.5.page2.job_expenses_25_net")).toBe(789);
    expect(value("schedule-ca.5.page2.total_itemized_28")).toBe(34521 + 789 + 380);
    expect(value(FORM_540_LINE_18)).toBe(35690);
  });

  it("line 27 below 0 lowers line 28; 0 prints nothing", () => {
    const below = run(withFacts(jisao.facts, [stated(CA_SCHEDULE_CA_LINE_27_KEY, -1200)]));
    expect(below.value("schedule-ca.5.page2.other_adjustments_27_amount")).toBe(-1200);
    expect(below.value("schedule-ca.5.page2.total_itemized_28")).toBe(34521 + 789 - 1200);
    const zero = run(withFacts(jisao.facts, [stated(CA_SCHEDULE_CA_LINE_27_KEY, 0)]));
    expect(zero.value("schedule-ca.5.page2.other_adjustments_27_amount")).toBeUndefined();
    expect(zero.value("schedule-ca.5.page2.other_adjustments_27_type")).toBeUndefined();
  });

  it("without the stated expenses, lines 19 and 20 are blank and line 22 is line 21", () => {
    const keys = [
      CA_MISC_DEDUCTION_KEYS.unreimbursedEmployeeExpenses,
      CA_MISC_DEDUCTION_KEYS.taxPreparationFees,
    ];
    const { value } = run(jisao.facts.filter((fact) => !keys.includes(fact.key as never)));
    expect(value("schedule-ca.5.page2.job_expenses_19")).toBeUndefined();
    expect(value("schedule-ca.5.page2.job_expenses_20")).toBeUndefined();
    expect(value("schedule-ca.5.page2.job_expenses_22_total")).toBe(1200);
  });
});

describe("Part II not in use", () => {
  it("a return with no Schedule A prints no stated Part II amount", () => {
    const facts = [
      ...ottilieScenario.facts,
      {
        ...ottilieScenario.facts[0]!,
        id: "f-t1",
        category: "state_local_tax",
        key: caScheduleCaAdditionKey("p2_6"),
        value: 900,
      },
      {
        ...ottilieScenario.facts[0]!,
        id: "f-t2",
        category: "other",
        key: CA_MISC_DEDUCTION_KEYS.taxPreparationFees,
        value: 300,
      },
      {
        ...ottilieScenario.facts[0]!,
        id: "f-t3",
        category: "state_local_tax",
        key: CA_SCHEDULE_CA_LINE_27_KEY,
        value: 500,
      },
    ];
    const { value } = run(facts, ottilieScenario.decisions);
    expect(value("schedule-ca.4.page2.taxes_6_additions")).toBeUndefined();
    expect(value("schedule-ca.5.page2.job_expenses_20")).toBeUndefined();
    expect(value("schedule-ca.5.page2.other_adjustments_27_amount")).toBeUndefined();
  });
});

describe("lines by rule", () => {
  const bind = (field: string, form: Record<string, unknown>) =>
    (
      (partIIStatedBindings as Record<string, unknown>)[field] as (
        f: unknown,
        i: unknown,
      ) => unknown
    )(form, {});

  it("line 8e column B, and lines 11 and 12 column C, are blank", () => {
    expect(bind("4.page2.interest_8e_subtractions", { "4.page2.interest_8e_federal": 9000 })).toBe(
      undefined,
    );
    expect(bind("5.page2.charity_11_additions", { "5.page2.charity_11_federal": 500 })).toBe(
      undefined,
    );
    expect(bind("5.page2.charity_12_additions", { "5.page2.charity_12_federal": 500 })).toBe(
      undefined,
    );
  });

  it("line 14 column C adds lines 11 to 13", () => {
    expect(bind("5.page2.charity_14_additions", { "5.page2.charity_13_additions": 400 })).toBe(400);
    expect(bind("5.page2.charity_14_additions", {})).toBeUndefined();
  });
});
