/*
 * Form 8840's rules with numbers: the substantial presence test and the
 * 183-day limit (federal/8840/lines.ts), and the layout of the stated answers.
 */

import { describe, expect, it } from "vitest";
import {
  claimOutcome,
  daysOf,
  firstNameAndInitial,
  line1Text,
  line20Boxes,
  meetsSubstantialPresenceTest,
  weightedDays,
} from "../../../../src/federal/8840/lines.js";

const days = (current: number, firstPreceding: number, secondPreceding: number) => ({
  current,
  firstPreceding,
  secondPreceding,
});

describe("substantial presence test", () => {
  it("Pub. 519 example: 120 days in each year counts 180 days, not a resident", () => {
    // irs-pub-519-2025::sec::substantial-presence-test::b01
    expect(weightedDays(days(120, 120, 120))).toBe(180);
    expect(meetsSubstantialPresenceTest(days(120, 120, 120))).toBe(false);
  });

  it("meets the test at exactly 183 weighted days, through the 1/3 of 2024", () => {
    expect(meetsSubstantialPresenceTest(days(150, 99, 0))).toBe(true);
    // 150 + 98 / 3 = 182.67: a fraction never rounds up.
    expect(meetsSubstantialPresenceTest(days(150, 98, 0))).toBe(false);
  });

  it("meets the test at exactly 183 weighted days, through the 1/6 of 2023", () => {
    expect(meetsSubstantialPresenceTest(days(180, 0, 18))).toBe(true);
    expect(meetsSubstantialPresenceTest(days(180, 0, 17))).toBe(false);
  });

  it("needs at least 31 days in 2025, whatever the earlier years", () => {
    expect(meetsSubstantialPresenceTest(days(30, 366, 366))).toBe(false);
    expect(meetsSubstantialPresenceTest(days(31, 366, 366))).toBe(true);
  });

  it("weights each year: 2025 in full, 2024 by 1/3, 2023 by 1/6", () => {
    expect(weightedDays(days(150, 120, 90))).toBe(205);
    expect(weightedDays(days(0, 3, 0))).toBe(1);
    expect(weightedDays(days(0, 0, 6))).toBe(1);
  });
});

describe("who can claim the exception", () => {
  const claim = { daysPresent2025: 150, daysPresent2024: 120, daysPresent2023: 90 };

  it("files with the test met and fewer than 183 days in 2025", () => {
    expect(claimOutcome({ ...claim, appliedForGreenCard: false })).toEqual({ files: true });
  });

  it("182 days in 2025 files; 183 days does not (general-instructions::b01)", () => {
    expect(claimOutcome({ ...claim, daysPresent2025: 182 }).files).toBe(true);
    expect(claimOutcome({ ...claim, daysPresent2025: 183 })).toMatchObject({
      files: false,
      reason: "not_eligible",
    });
  });

  it("a person who does not meet the test needs no exception", () => {
    expect(
      claimOutcome({ daysPresent2025: 120, daysPresent2024: 120, daysPresent2023: 120 }),
    ).toMatchObject({ files: false, reason: "no_substantial_presence" });
  });

  it("line 6 Yes files no form (line-6::b01)", () => {
    expect(claimOutcome({ ...claim, appliedForGreenCard: true })).toMatchObject({
      files: false,
      reason: "not_eligible",
    });
  });

  it("a tax home in the United States files no form (parts-ii-and-iii::b01)", () => {
    expect(claimOutcome({ ...claim, taxHomeInUnitedStates: true })).toMatchObject({
      files: false,
      reason: "not_eligible",
    });
  });

  it("line 12 No on a two-country claim files no form (26 CFR 301.7701(b)-2(e)(5))", () => {
    expect(
      claimOutcome({ ...claim, taxHomeChanged: true, subjectToResidentTax: false }),
    ).toMatchObject({
      files: false,
      reason: "not_eligible",
    });
    expect(claimOutcome({ ...claim, taxHomeChanged: true, subjectToResidentTax: true })).toEqual({
      files: true,
    });
    expect(claimOutcome({ ...claim, taxHomeChanged: false, subjectToResidentTax: false })).toEqual({
      files: true,
    });
  });

  it("a lawful permanent resident in 2025 files no form (general-instructions::b01)", () => {
    expect(claimOutcome({ ...claim, lawfulPermanentResident: true })).toMatchObject({
      files: false,
      reason: "not_eligible",
    });
  });

  it("files while a year of days is missing, so the days are asked", () => {
    expect(claimOutcome({ daysPresent2025: 150, daysPresent2024: 120 })).toEqual({ files: true });
    expect(daysOf({ daysPresent2025: 150, daysPresent2024: 120 })).toBeUndefined();
  });
});

describe("layout of the stated answers", () => {
  it("line 1: the visa, then the entry date as MM/DD/YYYY", () => {
    expect(line1Text({ visaOrStatus: "B-2", entryDate: "2025-10-27" })).toBe("B-2, 10/27/2025");
    expect(line1Text({ visaOrStatus: "VWP, United Kingdom", entryDate: "2025-03-02" })).toBe(
      "VWP, United Kingdom, 03/02/2025",
    );
    expect(line1Text({ visaOrStatus: "B-2" })).toBeUndefined();
  });

  it("the first name takes the middle initial when there is one", () => {
    expect(firstNameAndInitial("Ila", "R")).toBe("Ila R");
    expect(firstNameAndInitial("Ila", undefined)).toBe("Ila");
    expect(firstNameAndInitial(undefined, "R")).toBeUndefined();
  });

  it("line 20 holds four banks in boxes a to d; a fifth does not fit", () => {
    expect(line20Boxes(["A", "B"])).toEqual({
      fits: true,
      boxes: ["A", "B", undefined, undefined],
    });
    expect(line20Boxes(["A", "B", "C", "D"])).toEqual({ fits: true, boxes: ["A", "B", "C", "D"] });
    expect(line20Boxes(["A", "B", "C", "D", "E"])).toEqual({ fits: false });
  });
});
