/*
 * Schedule P (540NR) Section B1, lines 12 to 15 (state/ca/schedule-p-540nr/sectionB1.ts),
 * and Form 540NR lines 51 to 55 and 61, which take them. The made-up mayam
 * (single, joint custody head of household, a renter for seven months) is the
 * base; the other cases change her answers.
 */

import { describe, expect, it } from "vitest";
import { CA_HOUSEHOLD_CREDITS_KEY, CA_RENTERS_CREDIT_KEY } from "../../../../../src/facts/index.js";
import { pevinScenario } from "../../../../scenarios/synthetic/pevin/index.js";
import { pritalleScenario } from "../../../../scenarios/synthetic/pritalle/index.js";
import { evaluateReturn, NR, SP } from "./evaluateReturn.js";

const RESIDENCY = "decisions.scope.ca_residency";
/* mayam's record (facts.ts), with the months of question 11 changed. */
const RECORD = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
};
const withMonths = (months: number | undefined) => ({
  [CA_RENTERS_CREDIT_KEY]: { ...RECORD, californiaResidentRentalMonths: months },
});

describe("line 12, the joint custody head of household credit (mayam)", () => {
  const run = evaluateReturn();
  it("the credit from the Form 540NR worksheet: (1,235 − 153 + 0) × 30%", () =>
    expect(run.value(SP("2.part3.12_joint_custody_hoh_credit_from_540nr"))).toBe(325));
  it("the percentage is Form 540NR line 38: 34,000 / 44,975", () =>
    expect(run.value(SP("2.part3.12_joint_custody_hoh_credit_percentage"))).toBe("0.7560"));
  it("columns (a) to (c) run from line 11", () => {
    expect(run.value(SP("2.part3.12_joint_custody_hoh_credit_amount_col_a"))).toBe(246);
    expect(run.value(SP("2.part3.12_joint_custody_hoh_credit_used_col_b"))).toBe(246);
    expect(run.value(SP("2.part3.12_joint_custody_hoh_tax_balance_col_c"))).toBe(819 - 246);
  });
  it("lines 13 and 14 are blank: no credit claimed", () => {
    expect(run.value(SP("2.part3.13_dependent_parent_credit_from_540nr"))).toBeUndefined();
    expect(run.value(SP("2.part3.14_senior_hoh_credit_percentage"))).toBeUndefined();
    expect(run.value(SP("2.part3.14_senior_hoh_credit_amount_col_a"))).toBeUndefined();
  });
  it("line 10's blank after the name stays blank", () =>
    expect(run.value(SP("2.part3.10_prior_year_amt_entry"))).toBeUndefined());
});

describe("line 15, the renter's credit by months (mayam)", () => {
  it("seven months: $35, after line 12", () => {
    const run = evaluateReturn();
    expect(run.value(SP("2.part3.15_renters_credit_amount_col_a"))).toBe(35);
    expect(run.value(SP("2.part3.15_renters_credit_used_col_b"))).toBe(35);
    expect(run.value(SP("2.part3.15_renters_tax_balance_col_c"))).toBe(538);
  });
  it("the record is asked while its months are missing, and the line waits", () => {
    const run = evaluateReturn(withMonths(undefined));
    expect(run.pending.pendingFacts).toContain(CA_RENTERS_CREDIT_KEY);
    expect(run.value(SP("2.part3.15_renters_credit_amount_col_a"))).toBeUndefined();
    expect(run.value(NR("2.line.61_renters_credit"))).toBeUndefined();
  });
  it("five months: no credit (question 1)", () => {
    const run = evaluateReturn(withMonths(5));
    expect(run.value(SP("2.part3.15_renters_credit_amount_col_a"))).toBeUndefined();
    expect(run.value(NR("2.line.61_renters_credit"))).toBeUndefined();
    expect(run.value(NR("2.line.62_total_credits"))).toBe(246);
  });
  it("a nonresident all year: no credit", () => {
    const run = evaluateReturn(withMonths(0), { [RESIDENCY]: "non_resident" });
    expect(run.value(SP("2.part3.15_renters_credit_amount_col_a"))).toBeUndefined();
  });
  it("no rent paid for half the year: no credit", () => {
    const run = evaluateReturn({
      [CA_RENTERS_CREDIT_KEY]: { paidRentHalfYear: false, californiaResidentRentalMonths: 7 },
    });
    expect(run.pending.pendingFacts).not.toContain(CA_RENTERS_CREDIT_KEY);
    expect(run.value(SP("2.part3.15_renters_credit_amount_col_a"))).toBeUndefined();
  });
  it("no record within the income limit keeps Schedule P (540)'s reason", () => {
    const run = evaluateReturn({ [CA_RENTERS_CREDIT_KEY]: undefined });
    expect(run.reason(SP("2.part3.15_renters_credit_amount_col_a"))).toContain("Renter's Credit");
  });
  it("that gap reaches Form 540NR line 61 and the lines that add it, not a credit of 0", () => {
    const run = evaluateReturn({ [CA_RENTERS_CREDIT_KEY]: undefined });
    const reason = run.reason(SP("2.part3.15_renters_credit_used_col_b"));
    expect(reason).toContain("Renter's Credit");
    expect(run.reason(NR("2.line.61_renters_credit"))).toBe(reason);
    expect(run.reason(NR("2.line.62_total_credits"))).toBe(reason);
    expect(run.reason(NR("2.line.63_tax_after_credits"))).toBe(reason);
    expect(run.value(NR("1.line.55_credit_amount"))).toBe(246);
  });
});

describe("lines 13 and 14", () => {
  it("line 14, the senior credit: 2% of line 19 × the percentage, limited by the balance after line 12", () => {
    const run = evaluateReturn({
      [CA_HOUSEHOLD_CREDITS_KEY]: {
        jointCustodyHeadOfHousehold: true,
        seniorHeadOfHousehold: true,
      },
    });
    // 2% × 44,975 = 899.5 → 900; × .7560 = 680.4 → 680; the balance after line 12 is 573.
    expect(run.value(SP("2.part3.14_senior_hoh_credit_from_540nr"))).toBe(900);
    expect(run.value(SP("2.part3.14_senior_hoh_credit_percentage"))).toBe("0.7560");
    expect(run.value(SP("2.part3.14_senior_hoh_credit_amount_col_a"))).toBe(680);
    expect(run.value(SP("2.part3.14_senior_hoh_credit_used_col_b"))).toBe(573);
    expect(run.value(SP("2.part3.14_senior_hoh_tax_balance_col_c"))).toBe(0);
    // Line 15 has no tax left: used 0.
    expect(run.value(SP("2.part3.15_renters_credit_used_col_b"))).toBe(0);
    expect(run.value(NR("1.line.55_credit_amount"))).toBe(246 + 573);
    expect(run.value(NR("2.line.61_renters_credit"))).toBe(0);
    expect(run.value(NR("2.line.63_tax_after_credits"))).toBe(0);
  });

  it("line 13 needs married/RDP filing separately: on a single return it is blank", () => {
    const run = evaluateReturn({ [CA_HOUSEHOLD_CREDITS_KEY]: { dependentParent: true } });
    expect(run.value(SP("2.part3.13_dependent_parent_credit_from_540nr"))).toBeUndefined();
    expect(run.value(NR("1.line.55_credit_amount"))).toBeUndefined();
  });

  it("line 12 is not for a head of household (::line-51-…::b01)", () => {
    const run = evaluateReturn({}, { "decisions.scope.filing_status": "head_of_household" });
    expect(run.value(SP("2.part3.12_joint_custody_hoh_credit_from_540nr"))).toBeUndefined();
  });
});

describe("Form 540NR lines 51 to 55 and 61 take Section B1 (ca-540nr-booklet-2025::sec::schedule-p-540nr::b01)", () => {
  it("lines 51 to 54 are blank, line 55 is column (b) of lines 12 to 14, line 61 line 15's", () => {
    const run = evaluateReturn();
    for (const line of [
      "1.line.51_joint_custody_hoh_credit",
      "1.line.52_dependent_parent_credit",
      "1.line.53_senior_hoh_credit",
      "1.line.54_credit_percentage_whole_digit",
      "1.line.54_credit_percentage_decimal_digits",
    ]) {
      expect(run.field(NR(line))?.ok).toBe(false);
      expect(run.reason(NR(line))).not.toContain("Schedule P (540NR)");
    }
    expect(run.value(NR("1.line.55_credit_amount"))).toBe(246);
    expect(run.value(NR("2.line.61_renters_credit"))).toBe(35);
    expect(run.value(NR("2.line.62_total_credits"))).toBe(281);
    expect(run.value(NR("2.line.63_tax_after_credits"))).toBe(819 - 281);
    expect(run.value(NR("2.line.74_total_tax"))).toBe(538 + 4801);
  });

  it("no household credit and no renter's record: lines 55 and 61 blank (pevin, unchanged)", () => {
    const run = evaluateReturn({}, {}, pevinScenario);
    expect(run.value(NR("1.line.55_credit_amount"))).toBeUndefined();
    expect(run.value(NR("2.line.61_renters_credit"))).toBeUndefined();
    expect(run.value(NR("2.line.63_tax_after_credits"))).toBe(19569);
    expect(run.value(NR("2.line.74_total_tax"))).toBe(27398);
  });

  it("without Schedule P (540NR) Form 540NR figures its own worksheets: none claimed (pritalle)", () => {
    const run = evaluateReturn({}, {}, pritalleScenario);
    expect(run.files("schedule-p-540nr")).toBe(false);
    expect(run.value(NR("1.line.55_credit_amount"))).toBeUndefined();
    expect(run.reason(NR("1.line.55_credit_amount")) ?? "").not.toContain("Schedule P (540NR)");
    expect(run.value(NR("2.line.74_total_tax"))).toBe(4613);
  });
});
