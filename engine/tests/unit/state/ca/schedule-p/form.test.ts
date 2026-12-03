/*
 * Schedule P (540) on whole returns, with the kairen scenario as the base:
 * who files with a stated adjustment, line 4 (the instructions' two examples),
 * line 20 waiting for the AMT NOL carryover, line 17 for a qualified taxpayer,
 * line 22 for a child, the Section B1 credits, a fourth Section A2 credit on
 * line 9, Part III lines with no credit, Section C with no AMT, and "no facts,
 * nothing changes" on another return.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_KEYS,
  CA_HOUSEHOLD_CREDITS_KEY,
  CHILD_UNEARNED_INCOME_KEYS,
  makeCaRepealedCreditCarryoverFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { kairenScenario as base } from "../../../../scenarios/synthetic/kairen/index.js";
import { rolanScenario } from "../../../../scenarios/synthetic/rolan/index.js";
import { tcbCa005Scenario } from "../../../../scenarios/tcb-ca-005/index.js";
import type { Scenario } from "../../../../types.js";

const row = (scenario: Scenario, key: string, value: unknown, category = "other"): TaxFactRow => ({
  id: `f-${key}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-12-01T00:00:00Z",
});

/* The scenario's facts with each key in `overrides` replaced; null drops the key. */
function withFacts(scenario: Scenario, overrides: Record<string, unknown>): TaxFactRow[] {
  const kept = scenario.facts.filter((fact) => !(fact.key in overrides));
  const added = Object.entries(overrides)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => row(scenario, key, value));
  return [...kept, ...added];
}

function evaluate(scenario: Scenario, facts: TaxFactRow[], decisions?: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-p-form-test", taxYear: scenario.taxYear },
    facts,
    decisions: decisions ?? scenario.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("schedule-p", id);
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const missing = result.forms.get("schedule-p")?.missingInputs ?? [];
  return { field, value, line, files, missing };
}

const ADJUSTMENT_KEYS = Object.values(CA_AMT_ADJUSTMENT_KEYS);
const REPEALED_180 = makeCaRepealedCreditCarryoverFactKey("180");
const REPEALED_181 = makeCaRepealedCreditCarryoverFactKey("181");

/* kairen with no stated Part I answer and no Part III credit fact. */
const bare = withFacts(base, {
  ...Object.fromEntries(ADJUSTMENT_KEYS.map((key) => [key, null])),
  [CA_AMT_KEYS.amtiExclusion]: null,
  [CA_HOUSEHOLD_CREDITS_KEY]: null,
  [REPEALED_180]: null,
  [REPEALED_181]: null,
});

describe("who files", () => {
  it("does not file with none of its triggers (an NOL and a renter's record alone)", () => {
    expect(evaluate(base, bare).files("schedule-p")).toBe(false);
  });

  // Line 21 over line 22 with an adjustment on line 13b (::b-who-must-file::b01; whoFilesByLines.test.ts).
  it("files with one stated Part I adjustment that puts line 21 over line 22", () => {
    const facts = [...bare, row(base, CA_AMT_ADJUSTMENT_KEYS.depletion, 40000)];
    const run = evaluate(base, facts);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.line("0.line.13b_depletion")).toBe(40000);
  });

  it("does not file with a stated adjustment of 0", () => {
    const facts = [...bare, row(base, CA_AMT_ADJUSTMENT_KEYS.depletion, 0)];
    expect(evaluate(base, facts).files("schedule-p")).toBe(false);
  });
});

describe("line 4, interest on a home mortgage not used to buy, build or improve the home", () => {
  const itemizer = tcbCa005Scenario;
  const line14Of = (facts: TaxFactRow[]) =>
    evaluate(itemizer, facts).line("0.line.14_total_adjustments_preferences") as number;

  it("Example 1, Gregory: $950 of interest on a home equity loan that bought a ski boat is entered", () => {
    const facts = [
      ...itemizer.facts,
      row(itemizer, CA_AMT_ADJUSTMENT_KEYS.homeMortgageInterest, 950),
    ];
    const run = evaluate(itemizer, facts);
    expect(run.line("0.line.4_home_mortgage_interest")).toBe(950);
    expect(line14Of(facts)).toBe(line14Of(itemizer.facts) + 950);
  });

  it("Example 2, Jackie: interest on a loan that built a pool at the home has no entry", () => {
    expect(
      evaluate(itemizer, itemizer.facts).line("0.line.4_home_mortgage_interest"),
    ).toBeUndefined();
  });

  it("is blank for a filer who does not itemize (line 1 sends her to line 6)", () => {
    const facts = withFacts(base, { [CA_AMT_ADJUSTMENT_KEYS.homeMortgageInterest]: 950 });
    expect(evaluate(base, facts).line("0.line.4_home_mortgage_interest")).toBeUndefined();
  });
});

describe("line 6 and line 14", () => {
  it("takes the property tax refund away on line 14 (the form prints it in parentheses)", () => {
    const run = evaluate(base, base.facts);
    const without = evaluate(
      base,
      withFacts(base, { [CA_AMT_ADJUSTMENT_KEYS.propertyTaxRefund]: null }),
    );
    expect(run.line("0.line.6_property_tax_refund")).toBe(300);
    expect(run.line("0.line.14_total_adjustments_preferences")).toBe(
      (without.line("0.line.14_total_adjustments_preferences") as number) - 300,
    );
  });
});

describe("line 20, the AMT NOL deduction", () => {
  it("waits for the stated AMT NOL carryover on a return that deducts a regular NOL, and asks for it", () => {
    const run = evaluate(base, withFacts(base, { [CA_AMT_KEYS.nolCarryover]: null }));
    expect(run.line("0.line.16_nol_deductions")).toBe(3000);
    expect(run.line("1.line.20_amt_nol_deduction")).toBeUndefined();
    expect(run.line("1.line.21_alternative_minimum_taxable_income")).toBeUndefined();
    expect(run.missing).toContain(CA_AMT_KEYS.nolCarryover);
  });

  it("is 90% of line 19 when the carryover is larger", () => {
    const run = evaluate(base, withFacts(base, { [CA_AMT_KEYS.nolCarryover]: 900000 }));
    expect(run.line("1.line.20_amt_nol_deduction")).toBe(194844); // 216,493 × 90%
  });
});

describe("line 17, the AMTI exclusion of a qualified taxpayer", () => {
  /*
   * "A qualified taxpayer must exclude income, positive and negative
   * adjustments, and preference items attributable to any trade or business"
   * (ca-540-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b01, ::b04).
   * kairen with her Schedule C as her only trade or business: receipts of
   * $14,000, no business adjustment in Part I, and her business income on line 17.
   */
  const BUSINESS_ADJUSTMENTS = ADJUSTMENT_KEYS.filter(
    (key) =>
      key !== CA_AMT_ADJUSTMENT_KEYS.propertyTaxRefund &&
      key !== CA_AMT_ADJUSTMENT_KEYS.estateOrTrustBeneficiary,
  );
  const qualified = withFacts(base, {
    ...Object.fromEntries(BUSINESS_ADJUSTMENTS.map((key) => [key, null])),
    [CA_AMT_KEYS.amtiExclusion]: { aggregateGrossReceipts: 14000, businessTaxableIncome: 9293 },
  });

  it("enters the business income on line 17 and lowers the AMT on Form 540 line 61", () => {
    const run = evaluate(base, qualified);
    expect(run.line("0.line.13_other_adjustments_total")).toBeUndefined();
    expect(run.line("0.line.14_total_adjustments_preferences")).toBe(145406); // 5,706 − 300 + 140,000
    expect(run.line("0.line.17_amti_exclusion")).toBe(9293);
    expect(run.line("1.line.19_combine_lines_14_through_18")).toBe(186700); // + 47,587 + 3,000 − 9,293
    expect(run.line("1.line.21_alternative_minimum_taxable_income")).toBe(184700);
    expect(run.line("1.line.24_tentative_minimum_tax")).toBe(6437); // 91,951 × 7%
    expect(run.line("1.line.26_alternative_minimum_tax")).toBe(5046); // 6,437 − 1,391
    expect(run.line("3.part3.25_adjusted_amt_col_c")).toBe(919); // 5,046 − 2,400 − 1,727
    expect(run.value("form-540", "line.61_alternative_minimum_tax")).toBe(919);
  });

  it("is blank at $1,000,000 of receipts: the taxpayer is not qualified", () => {
    const facts = withFacts(base, {
      ...Object.fromEntries(BUSINESS_ADJUSTMENTS.map((key) => [key, null])),
      [CA_AMT_KEYS.amtiExclusion]: { aggregateGrossReceipts: 1000000, businessTaxableIncome: 9293 },
    });
    expect(evaluate(base, facts).line("0.line.17_amti_exclusion")).toBeUndefined();
  });
});

describe("Part III lines with no credit", () => {
  it("are blank, not gaps (::to-complete-part-iii::b01)", () => {
    const run = evaluate(base, base.facts);
    for (const id of [
      "1.part3.4_prison_inmate_labor_credit_col_a",
      "2.part3.6_credit_code",
      "2.part3.9_credit_amount_col_a",
      "3.part3.18_credit_code",
      "3.part3.19_credit_used_col_b",
      "3.part3.20_other_state_tax_credit_used_col_b",
      "3.part3.21_pte_elective_tax_credit_used_col_b",
    ]) {
      const result = run.field("schedule-p", id) as { unsupported?: boolean } | undefined;
      expect(result?.unsupported).not.toBe(true);
      expect(run.line(id)).toBeUndefined();
    }
  });
});

describe("line 22 for certain children under age 24", () => {
  it("is earned income (Form 1040 line 1z) plus $9,750 for a filer under 18 with a parent alive", () => {
    const facts = withFacts(base, {
      "identity.dob": "05/20/2009",
      [CHILD_UNEARNED_INCOME_KEYS.parentAlive]: true,
    });
    expect(evaluate(base, facts).line("1.line.22_exemption_amount")).toBe(47000 + 9750);
  });

  it("is not limited when both parents died", () => {
    const facts = withFacts(base, {
      "identity.dob": "05/20/2009",
      [CHILD_UNEARNED_INCOME_KEYS.parentAlive]: false,
    });
    expect(evaluate(base, facts).line("1.line.22_exemption_amount")).toBe(92749);
  });

  it("waits and asks for the student and support answers of a filer aged 19 to 23", () => {
    const run = evaluate(base, withFacts(base, { "identity.dob": "05/20/2004" }));
    expect(run.line("1.line.22_exemption_amount")).toBeUndefined();
    expect(run.missing).toEqual(
      expect.arrayContaining([
        CHILD_UNEARNED_INCOME_KEYS.fullTimeStudent,
        CHILD_UNEARNED_INCOME_KEYS.earnedIncomeOverHalfOfSupport,
      ]),
    );
  });
});

describe("Section B1 and Form 540 lines 43 and 44", () => {
  it("takes the joint custody head of household credit on line 12: 30% of Form 540 line 35", () => {
    const facts = withFacts(base, {
      [CA_HOUSEHOLD_CREDITS_KEY]: { jointCustodyHeadOfHousehold: true },
    });
    const run = evaluate(base, facts);
    expect(run.line("2.part3.12_joint_custody_hoh_credit_amount_col_a")).toBe(326); // 1,085 × 30%
    expect(run.line("2.part3.12_joint_custody_hoh_credit_used_col_b")).toBe(326);
    expect(run.line("2.part3.12_joint_custody_hoh_tax_balance_col_c")).toBe(759);
    expect(run.line("2.part3.15_renters_tax_balance_col_c")).toBe(699);
    expect(run.value("form-540", "line.43_credit_code")).toBe("170");
    expect(run.value("form-540", "line.43_credit_amount")).toBe(326);
  });

  it("leaves lines 12 to 14 blank with no claim", () => {
    const run = evaluate(base, withFacts(base, { [CA_HOUSEHOLD_CREDITS_KEY]: null }));
    expect(run.line("2.part3.14_senior_hoh_credit_amount_col_a")).toBeUndefined();
    expect(run.line("2.part3.15_renters_credit_used_col_b")).toBe(60);
  });
});

describe("line 9, a fourth Section A2 credit", () => {
  it("takes the fourth FTB 3540 Section A2 credit; with line 3 at 0 none is used", () => {
    const facts = withFacts(base, {
      [REPEALED_180]: null,
      [REPEALED_181]: null,
      [makeCaRepealedCreditCarryoverFactKey("240")]: 500,
      [makeCaRepealedCreditCarryoverFactKey("203")]: 600,
      [makeCaRepealedCreditCarryoverFactKey("175")]: 700,
      [makeCaRepealedCreditCarryoverFactKey("179")]: 800,
    });
    const run = evaluate(base, facts);
    expect(run.line("2.part3.9_credit_code")).toBe("179");
    expect(run.line("2.part3.9_credit_amount_col_a")).toBe(800);
    expect(run.line("2.part3.9_credit_used_col_b")).toBe(0);
    expect(run.line("2.part3.9_credit_carryover_col_d")).toBe(800);
  });
});

describe("Section C with no AMT", () => {
  it("enters the solar carryovers with nothing used, and line 25 is 0", () => {
    const facts = withFacts(base, { [CA_AMT_ADJUSTMENT_KEYS.estateOrTrustBeneficiary]: null });
    const run = evaluate(base, facts);
    expect(run.line("1.line.26_alternative_minimum_tax")).toBe(0);
    expect(run.line("3.part3.23_solar_energy_carryover_credit_amount_col_a")).toBe(2400);
    expect(run.line("3.part3.23_solar_energy_carryover_credit_used_col_b")).toBe(0);
    expect(run.line("3.part3.23_solar_energy_carryover_credit_carryover_col_d")).toBe(2400);
    expect(run.line("3.part3.25_adjusted_amt_col_c")).toBe(0);
    expect(run.value("form-540", "line.61_alternative_minimum_tax")).toBeUndefined();
    expect(run.value("form-3540", "0.line.1b_carryover_to_future_years_col_g")).toBe(2400);
  });
});

describe("no facts, nothing changes (rolan)", () => {
  it("leaves the newly ruled lines blank and Form 540 line 61 at line 26", () => {
    const run = evaluate(rolanScenario, rolanScenario.facts);
    for (const id of [
      "0.line.4_home_mortgage_interest",
      "0.line.6_property_tax_refund",
      "0.line.8_post_1986_depreciation",
      "0.line.12_estate_trust_beneficiaries",
      "0.line.13_other_adjustments_total",
      "0.line.17_amti_exclusion",
      "1.line.20_amt_nol_deduction",
      "2.part3.12_joint_custody_hoh_credit_amount_col_a",
      "2.part3.14_senior_hoh_credit_amount_col_a",
      "2.part3.15_renters_credit_amount_col_a",
      "3.part3.23_solar_energy_carryover_credit_amount_col_a",
      "3.part3.24_commercial_solar_carryover_credit_amount_col_a",
    ]) {
      expect(run.line(id)).toBeUndefined();
    }
    expect(run.line("3.part3.25_adjusted_amt_col_c")).toBe(
      run.line("1.line.26_alternative_minimum_tax"),
    );
    expect(run.value("form-540", "line.46_renters_credit")).toBeUndefined();
  });
});
