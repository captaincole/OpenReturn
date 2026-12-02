/*
 * Form 540NR arithmetic for the lines finished last (state/ca/540nr/lines.ts):
 * the household credits' worksheet and their prorated amounts (lines 51 to
 * 55), the renter's credit chart of the Form 540NR record (line 61) and the
 * code 400 limit. Every chart amount is a test, named by its source.
 */

import { describe, expect, it } from "vitest";
import type { CaRentersCreditFactValue } from "../../../../../src/facts/index.js";
import {
  custodyWorksheetLine3,
  nonresidentRentersCredit,
  proratedHouseholdCredits,
  rentersChartAmount,
  seniorsFundLimit,
} from "../../../../../src/state/ca/540nr/lines.js";
import {
  jointCustodyCredit,
  seniorHouseholdCredit,
} from "../../../../../src/state/ca/schedule-p/lines.js";

describe("lines 51 and 52: the worksheet (ca-540nr-booklet-2025::sec::line-51-credit-for-joint-custody-head-of-household::b02)", () => {
  it("line 3 is line 31 less line 11, plus line 41; 30% of it, up to $610", () => {
    const line3 = custodyWorksheetLine3(956, 306, 0);
    expect(line3).toBe(650);
    expect(jointCustodyCredit(line3)).toBe(195);
  });
  it("line 41 adds to line 1", () => {
    expect(custodyWorksheetLine3(5000, 306, 400)).toBe(5094);
  });
  it("the credit is never more than $610", () => {
    expect(jointCustodyCredit(custodyWorksheetLine3(20000, 306, 0))).toBe(610);
    expect(jointCustodyCredit(2033)).toBe(610);
    expect(jointCustodyCredit(2034)).toBe(610);
    expect(jointCustodyCredit(2030)).toBe(609);
  });
  it("exemption credits above the tax leave line 1 at 0", () => {
    expect(custodyWorksheetLine3(200, 306, 0)).toBe(0);
    expect(custodyWorksheetLine3(200, 306, 50)).toBe(50);
  });
});

describe("line 53: the senior head of household worksheet (::line-53-credit-for-senior-head-of-household-code-163::b02)", () => {
  it("2% of line 19, up to $1,860", () => {
    expect(seniorHouseholdCredit(39794, 45500)).toBe(796);
    expect(seniorHouseholdCredit(93000, 93000)).toBe(1860);
  });
  it("no credit with AGI over $98,652; the limit itself qualifies", () => {
    expect(seniorHouseholdCredit(90000, 98652)).toBe(1800);
    expect(seniorHouseholdCredit(90000, 98653)).toBe(0);
  });
});

describe("lines 54 and 55: Part II (ca-540nr-booklet-2025::sec::part-ii::b01)", () => {
  it("each credit times the percentage, then added", () => {
    expect(
      proratedHouseholdCredits({ jointCustody: 195, seniorHeadOfHousehold: 796 }, 0.6923),
    ).toBe(135 + 551);
  });
  it("a percentage of 1.0000 keeps each credit; the total equals its parts", () => {
    const credits = { jointCustody: 610, seniorHeadOfHousehold: 1860 };
    expect(proratedHouseholdCredits(credits, 1)).toBe(2470);
    expect(proratedHouseholdCredits({ dependentParent: 400 }, 1)).toBe(400);
  });
  it("a percentage of 0 leaves nothing", () => {
    expect(proratedHouseholdCredits({ dependentParent: 610 }, 0)).toBe(0);
  });
  it("no credit is ever more than its cap", () => {
    expect(proratedHouseholdCredits({ jointCustody: 900 }, 1)).toBe(610);
    expect(proratedHouseholdCredits({ seniorHeadOfHousehold: 2500 }, 1)).toBe(1860);
  });
});

describe("line 61: the chart of question 11 (ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b01)", () => {
  const SINGLE = [30, 35, 40, 45, 50, 55, 60];
  const OTHER = [60, 70, 80, 90, 100, 110];
  it.each(SINGLE.map((amount, index) => [index + 6, amount]))(
    "single or married/RDP filing separately, %i months: $%i",
    (months, amount) => {
      expect(rentersChartAmount("single", months)).toBe(amount);
      expect(rentersChartAmount("married_filing_separately", months)).toBe(amount);
    },
  );
  it.each(OTHER.map((amount, index) => [index + 6, amount]))(
    "married/RDP filing jointly, head of household or qualifying surviving spouse/RDP, %i months: $%i",
    (months, amount) => {
      expect(rentersChartAmount("married_filing_jointly", months)).toBe(amount);
      expect(rentersChartAmount("head_of_household", months)).toBe(amount);
      expect(rentersChartAmount("qualifying_surviving_spouse", months)).toBe(amount);
    },
  );
  it("12 months on the joint row is $120 (DECISION 540nr-1: the chart says File Form 540)", () => {
    expect(rentersChartAmount("married_filing_jointly", 12)).toBe(120);
  });
  it("part months count as the full months only; more than 12 reads as 12", () => {
    expect(rentersChartAmount("single", 8.6)).toBe(40);
    expect(rentersChartAmount("single", 14)).toBe(60);
  });
});

describe("line 61: the Form 540NR record", () => {
  const record: CaRentersCreditFactValue = {
    paidRentHalfYear: true,
    exemptPropertyHalfYear: false,
    homeownersExemption: "none",
    californiaResidentRentalMonths: 8,
  };
  const credit = (changes: Partial<CaRentersCreditFactValue>, line17 = 40000, status = "single") =>
    nonresidentRentersCredit({
      status: status as "single",
      line17,
      claimable: false,
      record: { ...record, ...changes },
    });

  it("8 months, single: $40", () => {
    expect(credit({})).toBe(40);
  });
  it("question 1: fewer than six full months as a resident, no credit", () => {
    expect(credit({ californiaResidentRentalMonths: 5 })).toBe("none");
    expect(credit({ californiaResidentRentalMonths: 0 })).toBe("none");
  });
  it("the months unstated: waiting", () => {
    expect(credit({ californiaResidentRentalMonths: undefined })).toBe("waiting");
  });
  it("question 2: line 17 over $53,994 single or $107,988 joint, no credit; the limit qualifies", () => {
    expect(credit({}, 53994)).toBe(40);
    expect(credit({}, 53995)).toBe("none");
    expect(credit({}, 107988, "married_filing_jointly")).toBe(80);
    expect(credit({}, 107989, "married_filing_jointly")).toBe("none");
    expect(credit({}, 53995, "married_filing_separately")).toBe("none");
  });
  it("question 3: no rent for half the year, no credit", () => {
    expect(credit({ paidRentHalfYear: false })).toBe("none");
  });
  it("question 6: exempt property, no credit", () => {
    expect(credit({ exemptPropertyHalfYear: true })).toBe("none");
  });
  it("question 11: a joint return where one spouse claimed the homeowner's exemption and they lived apart takes half the joint amount", () => {
    const apart = { homeownersExemption: "spouse" as const, separateResidencesAllYear: true };
    expect(
      credit({ ...apart, californiaResidentRentalMonths: 10 }, 60000, "married_filing_jointly"),
    ).toBe(50);
    expect(
      credit({ ...apart, separateResidencesAllYear: false }, 60000, "married_filing_jointly"),
    ).toBe("none");
  });
  it("questions 7 to 9: both spouses claimed the exemption, no credit", () => {
    expect(credit({ homeownersExemption: "both" }, 60000, "married_filing_jointly")).toBe("none");
  });
});

describe("code 400: the worksheet limit (ca-540nr-booklet-2025::sec::code-400::b01)", () => {
  it("$153 for each senior times line 38, to the nearest dollar", () => {
    expect(seniorsFundLimit(1, 0.6923)).toBe(106);
    expect(seniorsFundLimit(2, 0.5)).toBe(153);
    expect(seniorsFundLimit(2, 1)).toBe(306);
  });
  it("no senior exemption, no contribution", () => {
    expect(seniorsFundLimit(0, 1)).toBe(0);
  });
});
