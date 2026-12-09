/*
 * FTB 3835's arithmetic (lines.ts). The form and its instructions publish no
 * example with numbers (QUESTIONS.md), so these are limit tests: totals equal
 * their parts, the credit used never passes the credit or the tax, the
 * carryover is never negative, each threshold edge, and the recapture table.
 */

import { describe, expect, it } from "vitest";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  BUSINESS_CREDIT_LIMIT,
  carryoverAfterDisposition,
  creditUsedUpToTax,
  dispositionRecapture,
  dispositionRecapturePercent,
  ELECTED_REFUNDABLE_UNDER_THE_LIMIT,
  HISTORIC_REHAB_CREDIT_CODE,
  limitCanBind,
  line3,
  line4,
  line6,
  RESIDENCE_MAGI_LIMIT,
  residenceCreditInRange,
  residenceMagiEligible,
  residenceRecapture,
  section86Magi,
  wholeCredit,
} from "../../../../../src/state/ca/3835/lines.js";

describe("FTB 3835 lines 1 to 4", () => {
  it("rounds the stated credit and carryover to whole dollars", () => {
    expect(wholeCredit(22000.49)).toBe(22000);
    expect(wholeCredit(22000.5)).toBe(22001);
    expect(line3(1299.5)).toBe(1300);
  });

  it("line 4 adds lines 1 to 3, and a blank line adds nothing", () => {
    expect(line4(22000, undefined, 0)).toBe(22000);
    expect(line4(undefined, 15000, 4000)).toBe(19000);
    expect(line4(undefined, undefined, 700)).toBe(700);
  });
});

describe("the qualified residence range: $5,000 to $25,000", () => {
  it("holds both edges and nothing outside", () => {
    expect(residenceCreditInRange(4999)).toBe(false);
    expect(residenceCreditInRange(5000)).toBe(true);
    expect(residenceCreditInRange(25000)).toBe(true);
    expect(residenceCreditInRange(25001)).toBe(false);
  });
});

describe("FTB 3835 lines 5a to 6", () => {
  it("line 5a is never more than the credit or the tax left", () => {
    expect(creditUsedUpToTax(22000, 9705)).toBe(9705);
    expect(creditUsedUpToTax(3000, 9705)).toBe(3000);
    expect(creditUsedUpToTax(3000, -50)).toBe(0);
  });

  it("line 6 is line 4 less lines 5a, 5b and 5c, never below 0", () => {
    expect(line6(22000, 9705, 0, 0)).toBe(12295);
    expect(line6(22000, 22000, 0, 0)).toBe(0);
    expect(line6(1000, 1200, 0, 0)).toBe(0);
    const total = 22000;
    const used = creditUsedUpToTax(total, 9705);
    expect(used + line6(total, used, ASSIGNED_CREDIT_OF_AN_INDIVIDUAL, 0)).toBe(total);
  });

  it("an individual assigns nothing and elects nothing under the $5,000,000 limit", () => {
    expect(ASSIGNED_CREDIT_OF_AN_INDIVIDUAL).toBe(0);
    expect(ELECTED_REFUNDABLE_UNDER_THE_LIMIT).toBe(0);
    expect(limitCanBind(BUSINESS_CREDIT_LIMIT)).toBe(false);
    expect(limitCanBind(BUSINESS_CREDIT_LIMIT + 1)).toBe(true);
  });

  it("uses credit code 243", () => {
    expect(HISTORIC_REHAB_CREDIT_CODE).toBe("243");
  });
});

describe("FTB 3835 line 7, recapture", () => {
  it("a qualified residence recaptures the whole credit allowed", () => {
    expect(residenceRecapture(18000)).toBe(18000);
    expect(residenceRecapture(18000.5)).toBe(18001);
  });

  it("a disposition recaptures 100, 80, 60, 40, 20 and 0 percent by full years (Form 4255 line 15 table)", () => {
    const placed = "2020-06-15";
    expect(dispositionRecapture(40000, placed, "2021-05-31")).toBe(40000);
    expect(dispositionRecapture(40000, placed, "2021-06-01")).toBe(32000);
    expect(dispositionRecapture(40000, placed, "2021-06-15")).toBe(32000);
    expect(dispositionRecapture(40000, placed, "2022-09-30")).toBe(24000);
    expect(dispositionRecapture(40000, placed, "2023-06-15")).toBe(16000);
    expect(dispositionRecapture(40000, placed, "2024-12-31")).toBe(8000);
    expect(dispositionRecapture(40000, placed, "2025-06-15")).toBe(0);
  });

  it("counts full years from the first day of the month placed in service (Form 4255 line 10)", () => {
    // 2022-06-01 to 2025-06-10 is 3 full years (40%); from 2022-06-20 it would be 2 (60%).
    expect(dispositionRecapture(40000, "2022-06-20", "2025-06-10")).toBe(16000);
  });

  it("is never more than the credit allowed", () => {
    expect(dispositionRecapture(12345, "2025-01-01", "2025-02-01")).toBe(12345);
  });

  it("reduces carryover by the IRC section 50(a)(1)(B) recapture percentage on disposition (3835-F2)", () => {
    expect(dispositionRecapturePercent("2023-06-15", "2025-09-30")).toBe(60);
    // 2 full years -> 60% reduction: $20,000 - $12,000 = $8,000.
    expect(carryoverAfterDisposition(20000, "2023-06-15", "2025-09-30")).toBe(8000);
    // 0 full years -> 100% reduction -> $0.
    expect(carryoverAfterDisposition(10000, "2025-01-15", "2025-08-01")).toBe(0);
    // 5 full years -> 0% reduction -> full carryover kept.
    expect(carryoverAfterDisposition(10000, "2020-06-15", "2025-06-15")).toBe(10000);
    // $0 carryover stays $0.
    expect(carryoverAfterDisposition(0, "2023-06-15", "2025-09-30")).toBe(0);
  });
});

describe("FTB 3835 qualified residence MAGI limit (3835-F1)", () => {
  it("allows $200,000 or less and disallows above $200,000", () => {
    expect(RESIDENCE_MAGI_LIMIT).toBe(200_000);
    expect(residenceMagiEligible(200_000)).toBe(true);
    expect(residenceMagiEligible(200_001)).toBe(false);
  });

  it("computes IRC section 86(b)(2) MAGI with all statutory add-backs and exclusions", () => {
    expect(
      section86Magi({
        federalAgi: 180_000,
        taxableSocialSecurity: 15_000,
        taxExemptInterest: 5_000,
        studentLoanInterest: 2_500,
        savingsBondExclusion: 4_000,
        educatorExpenseReduction: 300,
        adoptionBenefitsExcluded: 6_000,
        foreignExcluded: 10_000,
        americanSamoaExcluded: 3_000,
        puertoRicoExcluded: 2_000,
      }),
    ).toBe(197_200);
  });
});
