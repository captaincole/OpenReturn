/*
 * Schedule P (540NR) Section B1 arithmetic (state/ca/schedule-p-540nr/sectionB1Lines.ts):
 * the Form 540NR household credit worksheets, the credit percentage, the
 * prorated credit with its cap, and the renter's credit chart by months.
 */

import { describe, expect, it } from "vitest";
import {
  HOUSEHOLD_CREDIT_CAP,
  householdCreditPercentage,
  jointCustodyCredit540NR,
  partYearRentersCredit,
  proratedHouseholdCredit,
  SENIOR_HOUSEHOLD_CREDIT_CAP,
  seniorHouseholdCredit540NR,
} from "../../../../../src/state/ca/schedule-p-540nr/sectionB1Lines.js";

describe("the credit percentage (Form 540NR line 54, ca-540nr-booklet-2025::sec::part-i::b01)", () => {
  it("FTB Pub. 1100, the credits example: 48,572 / 60,000 = .8095 (ftb-pub-1100-2025::sec::credits::b01)", () =>
    expect(householdCreditPercentage(48572, 60000)).toBe(0.8095));
  it("the Pub. 1100 example's exemption credit: 149 × .8095 = 121", () =>
    expect(proratedHouseholdCredit(149, 0.8095, HOUSEHOLD_CREDIT_CAP)).toBe(121));
  it("more than 1 enters 1.0000", () => expect(householdCreditPercentage(70000, 60000)).toBe(1));
  it("no California taxable income is 0", () =>
    expect(householdCreditPercentage(0, 60000)).toBe(0));
});

describe("the joint custody worksheet of Form 540NR (::line-51-credit-for-joint-custody-head-of-household::b02)", () => {
  it("line 31 less line 11, plus line 41, times 30%", () =>
    expect(jointCustodyCredit540NR(1235, 153, 0)).toBe(325));
  it("line 41 adds to the base", () => expect(jointCustodyCredit540NR(1235, 153, 100)).toBe(355));
  it("is never more than $610", () => expect(jointCustodyCredit540NR(9000, 153, 0)).toBe(610));
  it("a base of $2,187 is past the $610 cap", () =>
    expect(jointCustodyCredit540NR(2187, 0, 0)).toBe(610));
  it("line 1 is not taken below 0", () => expect(jointCustodyCredit540NR(100, 306, 50)).toBe(15));
});

describe("the senior head of household worksheet (::line-53-credit-for-senior-head-of-household-code-163::b02)", () => {
  it("2% of line 19", () => expect(seniorHouseholdCredit540NR(44975, 50681)).toBe(900));
  it("is never more than $1,860", () =>
    expect(seniorHouseholdCredit540NR(96000, 98000)).toBe(SENIOR_HOUSEHOLD_CREDIT_CAP));
  it("AGI of exactly $98,652 still qualifies", () =>
    expect(seniorHouseholdCredit540NR(50000, 98652)).toBe(1000));
  it("AGI over $98,652 gives no credit", () =>
    expect(seniorHouseholdCredit540NR(50000, 98653)).toBe(0));
});

describe("the prorated credit is the lesser of the product and the cap (::part-ii::b01)", () => {
  it("the mayam line: 325 × .7560 = 245.7", () =>
    expect(proratedHouseholdCredit(325, 0.756, HOUSEHOLD_CREDIT_CAP)).toBe(246));
  it("a full percentage keeps the credit", () =>
    expect(proratedHouseholdCredit(610, 1, HOUSEHOLD_CREDIT_CAP)).toBe(610));
  it("never more than the credit's cap", () => {
    expect(proratedHouseholdCredit(5000, 1, HOUSEHOLD_CREDIT_CAP)).toBe(610);
    expect(proratedHouseholdCredit(5000, 1, SENIOR_HOUSEHOLD_CREDIT_CAP)).toBe(1860);
  });
  it("never more than the credit itself", () => {
    for (const ratio of [0, 0.25, 0.5, 0.9999, 1]) {
      expect(proratedHouseholdCredit(400, ratio, HOUSEHOLD_CREDIT_CAP)).toBeLessThanOrEqual(400);
    }
  });
});

describe("the renter's credit chart by months (ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b01)", () => {
  const single: Array<[number, number]> = [
    [6, 30],
    [7, 35],
    [8, 40],
    [9, 45],
    [10, 50],
    [11, 55],
    [12, 60],
  ];
  const joint: Array<[number, number]> = [
    [6, 60],
    [7, 70],
    [8, 80],
    [9, 90],
    [10, 100],
    [11, 110],
  ];
  it.each(single)("single or married/RDP filing separately, %i months: $%i", (months, amount) =>
    expect(partYearRentersCredit(60, months)).toBe(amount),
  );
  it.each(joint)("joint, head of household or surviving spouse, %i months: $%i", (months, amount) =>
    expect(partYearRentersCredit(120, months)).toBe(amount),
  );
  it("half of the joint amount when one spouse claimed the homeowner's exemption: 9 months is $45", () =>
    expect(partYearRentersCredit(60, 9)).toBe(45));
  it("under six months: no credit (question 1)", () => {
    expect(partYearRentersCredit(60, 5)).toBeNull();
    expect(partYearRentersCredit(120, 0)).toBeNull();
  });
  it("more than 12 months counts as 12", () => expect(partYearRentersCredit(60, 13)).toBe(60));
});
