/*
 * The pure arithmetic of the Form 1040 lines finished last (federal/1040/lines.ts):
 * the Standard Deduction Worksheet for Dependents, the QCD and PSO limits, and
 * the split of an overpayment among lines 35a and 36. The instructions give no
 * worked example with numbers for these lines; each test is a limit or an edge
 * of the rule as written.
 */

import { describe, expect, it } from "vitest";
import {
  PSO_LIMIT_PER_PERSON,
  QCD_LIMIT_PER_PERSON,
  cappedPerPerson,
  dependentStandardDeduction,
  excludedPart,
  splitOverpayment,
} from "../../../../src/federal/1040/lines.js";

describe("Standard Deduction Worksheet for Dependents (irs-1040-inst-2025::sec::line-16::b03)", () => {
  const single = { base: 15_750, status: "single" as const, boxes: 0 };

  it("earned income of $900 or less: line 2 is $1,350", () => {
    expect(dependentStandardDeduction({ ...single, earnedIncome: 0 })).toBe(1_350);
    expect(dependentStandardDeduction({ ...single, earnedIncome: 900 })).toBe(1_350);
  });

  it("earned income over $900: earned income plus $450", () => {
    expect(dependentStandardDeduction({ ...single, earnedIncome: 901 })).toBe(1_351);
    expect(dependentStandardDeduction({ ...single, earnedIncome: 4_000 })).toBe(4_450);
  });

  it("line 4a is never more than line 3, the amount for the filing status", () => {
    expect(dependentStandardDeduction({ ...single, earnedIncome: 15_300 })).toBe(15_750);
    expect(dependentStandardDeduction({ ...single, earnedIncome: 40_000 })).toBe(15_750);
    expect(
      dependentStandardDeduction({
        earnedIncome: 40_000,
        base: 31_500,
        status: "married_filing_jointly",
        boxes: 0,
      }),
    ).toBe(31_500);
  });

  it("line 4b: $2,000 a box single or head of household, $1,600 married", () => {
    expect(dependentStandardDeduction({ ...single, earnedIncome: 0, boxes: 2 })).toBe(5_350);
    expect(
      dependentStandardDeduction({
        earnedIncome: 2_000,
        base: 23_625,
        status: "head_of_household",
        boxes: 1,
      }),
    ).toBe(4_450);
    expect(
      dependentStandardDeduction({
        earnedIncome: 2_000,
        base: 31_500,
        status: "married_filing_jointly",
        boxes: 3,
      }),
    ).toBe(2_450 + 4_800);
    expect(
      dependentStandardDeduction({
        earnedIncome: 2_000,
        base: 15_750,
        status: "married_filing_separately",
        boxes: 1,
      }),
    ).toBe(4_050);
  });
});

describe("QCD and PSO limits", () => {
  it("each person's QCDs stop at $108,000 (attach-form-s-1099-r-to::b03)", () => {
    expect(QCD_LIMIT_PER_PERSON).toBe(108_000);
    expect(cappedPerPerson({ taxpayer: 120_000 }, QCD_LIMIT_PER_PERSON, false)).toBe(108_000);
    expect(cappedPerPerson({ taxpayer: 120_000, spouse: 50_000 }, QCD_LIMIT_PER_PERSON, true)).toBe(
      158_000,
    );
  });

  it("the spouse's amount counts on a joint return only", () => {
    expect(cappedPerPerson({ taxpayer: 1_000, spouse: 2_000 }, QCD_LIMIT_PER_PERSON, false)).toBe(
      1_000,
    );
  });

  it("the PSO exclusion is the smaller of the premiums or $3,000 a person (insurance-premiums-for-retired::b01)", () => {
    expect(PSO_LIMIT_PER_PERSON).toBe(3_000);
    expect(cappedPerPerson({ taxpayer: 2_400 }, PSO_LIMIT_PER_PERSON, false)).toBe(2_400);
    expect(cappedPerPerson({ taxpayer: 3_600, spouse: 3_100 }, PSO_LIMIT_PER_PERSON, true)).toBe(
      6_000,
    );
  });

  it("an exclusion never takes more than the taxable amount", () => {
    expect(excludedPart(7_000, 5_000)).toBe(5_000);
    expect(excludedPart(4_000, 5_000)).toBe(4_000);
    expect(excludedPart(0, 5_000)).toBe(0);
  });

  it("no amounts, no exclusion", () => {
    expect(cappedPerPerson({}, QCD_LIMIT_PER_PERSON, true)).toBe(0);
  });
});

describe("lines 35a and 36 (irs-1040-inst-2025::sec::figuring-the-penalty::b01)", () => {
  it("line 36 is the stated amount; line 35a the rest", () => {
    expect(splitOverpayment(3_986, 0, 1_000)).toEqual({ line35a: 2_986, line36: 1_000 });
  });

  it("lines 35a, 36 and 38 add up to line 34", () => {
    const split = splitOverpayment(3_000, 200, 1_000);
    expect(split.line35a + split.line36 + 200).toBe(3_000);
  });

  it("line 36 is never more than the overpayment less the penalty", () => {
    expect(splitOverpayment(3_000, 200, 5_000)).toEqual({ line35a: 0, line36: 2_800 });
  });

  it("a penalty more than the overpayment leaves 0 on lines 35a and 36", () => {
    expect(splitOverpayment(300, 450, 1_000)).toEqual({ line35a: 0, line36: 0 });
  });
});
