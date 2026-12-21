/*
 * Form 540 arithmetic for the lines finished last (state/ca/540/lines.ts):
 * the Estimated Use Tax Lookup Table, the renter's credit record, the
 * Standard Deduction Worksheet for Dependents, line 7 with line 6 checked and
 * line 111. Block ids are in ca-540-inst-2025::sec:: unless named.
 */

import { describe, expect, it } from "vitest";
import type { CaRentersCreditFactValue } from "../../../../../src/facts/index.js";
import {
  amountYouOwe,
  dependentStandardDeduction,
  estimatedUseTax,
  excessOf,
  personalExemptionCount,
  rentersCredit,
  rentersRecordComplete,
} from "../../../../../src/state/ca/540/lines.js";

describe("the Estimated Use Tax Lookup Table (estimated-use-tax-lookup-table::b02)", () => {
  it("gives each band's amount at both ends of the band", () => {
    const cases: Array<[number, number]> = [
      [0, 1],
      [9_999, 1],
      [10_000, 1],
      [19_999, 1],
      [20_000, 2],
      [29_999, 2],
      [30_000, 3],
      [49_999, 4],
      [50_000, 5],
      [69_999, 6],
      [70_000, 7],
      [89_999, 8],
      [91_800, 9],
      [99_999, 9],
      [100_000, 11],
      [124_999, 11],
      [125_000, 14],
      [150_000, 16],
      [175_000, 19],
      [199_999, 19],
    ];
    expect(cases.map(([agi]) => estimatedUseTax(agi))).toEqual(cases.map(([, tax]) => tax));
  });

  it("more than $199,999: AGI times 0.010%, to the nearest dollar", () => {
    expect(estimatedUseTax(200_000)).toBe(20);
    // Exact product: $254,950 × 0.010% = $25.495 -> $25; $255,000 × 0.010% = $25.50 -> $26.
    expect(estimatedUseTax(254_940)).toBe(25);
    expect(estimatedUseTax(254_950)).toBe(25);
    expect(estimatedUseTax(255_000)).toBe(26);
    expect(estimatedUseTax(1_000_000)).toBe(100);
  });
});

const rented: CaRentersCreditFactValue = {
  paidRentHalfYear: true,
  exemptPropertyHalfYear: false,
  homeownersExemption: "none",
};

const credit = (
  status: Parameters<typeof rentersCredit>[0]["status"],
  caAgi: number,
  record: CaRentersCreditFactValue = rented,
  claimable = false,
) => rentersCredit({ status, caAgi, record, claimable });

describe("the renter's credit record", () => {
  it("question 11: $60 single or separate, $120 joint, head of household or surviving spouse", () => {
    expect(credit("single", 30_000)).toBe(60);
    expect(credit("married_filing_separately", 30_000)).toBe(60);
    expect(credit("married_filing_jointly", 30_000)).toBe(120);
    expect(credit("head_of_household", 30_000)).toBe(120);
    expect(credit("qualifying_surviving_spouse", 30_000)).toBe(120);
  });

  it("question 2: the income limit is inclusive ($53,994 and $107,988)", () => {
    expect(credit("single", 53_994)).toBe(60);
    expect(credit("single", 53_995)).toBe("none");
    expect(credit("married_filing_separately", 53_994)).toBe(60);
    expect(credit("married_filing_separately", 53_995)).toBe("none");
    expect(credit("married_filing_jointly", 107_988)).toBe(120);
    expect(credit("married_filing_jointly", 107_989)).toBe("none");
    expect(credit("head_of_household", 107_988)).toBe(120);
  });

  it("questions 3 to 6 stop the credit", () => {
    expect(credit("single", 30_000, { paidRentHalfYear: false })).toBe("none");
    expect(credit("single", 30_000, { ...rented, exemptPropertyHalfYear: true })).toBe("none");
    expect(credit("single", 30_000, rented, true)).toBe("waiting");
    expect(credit("single", 30_000, { ...rented, livedWithClaimerHalfYear: true }, true)).toBe(
      "none",
    );
    expect(credit("single", 30_000, { ...rented, livedWithClaimerHalfYear: false }, true)).toBe(60);
  });

  it("questions 7 to 10: the homeowner's property tax exemption", () => {
    const claimed = (homeownersExemption: CaRentersCreditFactValue["homeownersExemption"]) => ({
      ...rented,
      homeownersExemption,
    });
    expect(credit("single", 30_000, claimed("taxpayer"))).toBe("none");
    expect(credit("married_filing_separately", 30_000, claimed("taxpayer"))).toBe("none");
    expect(credit("married_filing_jointly", 30_000, claimed("both"))).toBe("none");
    expect(credit("married_filing_jointly", 30_000, claimed("spouse"))).toBe("waiting");
    const apart = (who: "taxpayer" | "spouse", separate: boolean) => ({
      ...claimed(who),
      separateResidencesAllYear: separate,
    });
    expect(credit("married_filing_jointly", 30_000, apart("spouse", true))).toBe(60);
    expect(credit("married_filing_jointly", 30_000, apart("taxpayer", true))).toBe(60);
    expect(credit("married_filing_jointly", 30_000, apart("spouse", false))).toBe("none");
    expect(credit("married_filing_separately", 30_000, apart("spouse", true))).toBe(60);
    expect(credit("married_filing_separately", 30_000, apart("spouse", false))).toBe("none");
    expect(
      credit("married_filing_jointly", 30_000, { ...rented, homeownersExemption: undefined }),
    ).toBe("waiting");
  });

  it("a record is complete when no question it reaches is unanswered", () => {
    expect(rentersRecordComplete(rented, "single", false)).toBe(true);
    expect(rentersRecordComplete({ paidRentHalfYear: true }, "single", false)).toBe(false);
    expect(rentersRecordComplete({ paidRentHalfYear: false }, "single", true)).toBe(true);
    expect(rentersRecordComplete(rented, "single", true)).toBe(false);
  });
});

describe("the California Standard Deduction Worksheet for Dependents", () => {
  it("line 1 is $1,350 with earned income of $900 or less, else earned income plus $450", () => {
    expect(dependentStandardDeduction(0, "single")).toBe(1_350);
    expect(dependentStandardDeduction(900, "single")).toBe(1_350);
    expect(dependentStandardDeduction(901, "single")).toBe(1_351);
    expect(dependentStandardDeduction(4_000, "single")).toBe(4_450);
  });

  it("line 5 is never more than line 4 ($5,706 or $11,412)", () => {
    expect(dependentStandardDeduction(5_256, "single")).toBe(5_706);
    expect(dependentStandardDeduction(5_255, "single")).toBe(5_705);
    expect(dependentStandardDeduction(20_000, "married_filing_separately")).toBe(5_706);
    expect(dependentStandardDeduction(7_000, "married_filing_jointly")).toBe(7_450);
    expect(dependentStandardDeduction(20_000, "married_filing_jointly")).toBe(11_412);
    expect(dependentStandardDeduction(20_000, "head_of_household")).toBe(11_412);
  });
});

describe("line 7 with line 6 checked (line-7-personal-exemptions::b01)", () => {
  it("follows the form with no one claimable", () => {
    expect(personalExemptionCount("single", false, false)).toBe(1);
    expect(personalExemptionCount("married_filing_jointly", false, false)).toBe(2);
    expect(personalExemptionCount("qualifying_surviving_spouse", false, false)).toBe(2);
  });

  it("0 for single, separate and head of household; 1 or 0 on a joint return", () => {
    expect(personalExemptionCount("single", true, false)).toBe(0);
    expect(personalExemptionCount("married_filing_separately", true, false)).toBe(0);
    expect(personalExemptionCount("head_of_household", true, false)).toBe(0);
    expect(personalExemptionCount("married_filing_jointly", true, false)).toBe(1);
    expect(personalExemptionCount("married_filing_jointly", false, true)).toBe(1);
    expect(personalExemptionCount("married_filing_jointly", true, true)).toBe(0);
  });
});

describe("line 111 (line-111-amount-you-owe::b01)", () => {
  it("with no amount on line 99: lines 94, 96, 100 and 110", () => {
    expect(amountYouOwe({ line94: 9, line96: 0, line100: 1_518, line110: 230 })).toBe(1_757);
    expect(amountYouOwe({ line99: 0 })).toBeUndefined();
  });

  it("with an amount on line 99: only the part of line 110 above it", () => {
    expect(amountYouOwe({ line99: 1_799, line110: 5_035 })).toBe(3_236);
    expect(amountYouOwe({ line99: 1_799, line110: 230 })).toBeUndefined();
    expect(amountYouOwe({ line99: 1_799, line110: 1_799 })).toBeUndefined();
    // $100 available, $150 of contributions: $50, not the whole $150.
    expect(amountYouOwe({ line99: 100, line110: 150 })).toBe(50);
  });

  it("excessOf is blank unless the first is larger", () => {
    expect(excessOf(5, 3)).toBe(2);
    expect(excessOf(3, 3)).toBeUndefined();
    expect(excessOf(2, 3)).toBeUndefined();
  });
});
