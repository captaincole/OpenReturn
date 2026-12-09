/*
 * FTB 3521's arithmetic (lines.ts). The form and its instructions publish no
 * example with numbers (QUESTIONS.md), so these are the stated rules of
 * General Information B and limit tests: each line is its parts, the smaller
 * of the amounts wins, nothing goes below zero.
 */

import { describe, expect, it } from "vitest";
import {
  ALLOCATED_OR_ASSIGNED_BY_AN_INDIVIDUAL,
  applicablePercentageOf,
  buildingCreditOf,
  columnDOf,
  line11Of,
  line13Of,
  line2Of,
  line3Of,
  line4Of,
  line6Of,
  line9Of,
  LOW_INCOME_HOUSING_CREDIT_CODE,
  lowIncomePortionOf,
  monthYearText,
  partIIIColumnOf,
  percentText,
  usesTreasuryPercentage,
  yearOfMonth,
} from "../../../../../src/state/ca/3521/lines.js";

describe("line 19, the applicable percentage (General Information B)", () => {
  it("new building, not federally subsidized: the Treasury percentage, then 30% less three of them", () => {
    expect(applicablePercentageOf("new_not_federally_subsidized", 1, 0.09)).toBe(900);
    expect(applicablePercentageOf("new_not_federally_subsidized", 3, 0.09)).toBe(900);
    expect(applicablePercentageOf("new_not_federally_subsidized", 4, 0.09)).toBe(300);
    expect(applicablePercentageOf("new_not_federally_subsidized", 4, 0.0915)).toBe(255);
  });

  it("federally subsidized or at risk: the Treasury percentage, then 13% less three of them", () => {
    expect(applicablePercentageOf("federally_subsidized_or_at_risk", 2, 0.04)).toBe(400);
    expect(applicablePercentageOf("federally_subsidized_or_at_risk", 4, 0.04)).toBe(100);
    // Three years at 4.5% are 13.5%, more than 13%: the 4th year is 0, never below.
    expect(applicablePercentageOf("federally_subsidized_or_at_risk", 4, 0.045)).toBe(0);
  });

  it("the fixed allocations: 9% then 3%, 30% then 5%, 20% then 15%", () => {
    expect(applicablePercentageOf("federally_subsidized_2020", 1)).toBe(900);
    expect(applicablePercentageOf("federally_subsidized_2020", 4)).toBe(300);
    expect(applicablePercentageOf("substantial_rehabilitation_2001", 3)).toBe(3000);
    expect(applicablePercentageOf("substantial_rehabilitation_2001", 4)).toBe(500);
    expect(applicablePercentageOf("farmworker_federally_subsidized", 2)).toBe(2000);
    expect(applicablePercentageOf("farmworker_federally_subsidized", 4)).toBe(1500);
  });

  it("waits for the Treasury percentage only where the rule uses it", () => {
    expect(applicablePercentageOf("new_not_federally_subsidized", 1)).toBeUndefined();
    expect(usesTreasuryPercentage("new_not_federally_subsidized")).toBe(true);
    expect(usesTreasuryPercentage("federally_subsidized_or_at_risk")).toBe(true);
    expect(usesTreasuryPercentage("federally_subsidized_2020")).toBe(false);
  });

  it("each of the four years adds to the total the 4th-year rule names", () => {
    const years = [1, 2, 3, 4].map((year) =>
      applicablePercentageOf("new_not_federally_subsidized", year, 0.0912),
    );
    expect(years.reduce((total, each) => (total as number) + (each as number), 0)).toBe(3000);
  });
});

describe("line 17, the low-income portion", () => {
  it("is the smaller of the unit and floor-space percentages, to 4 places", () => {
    const units = {
      lowIncomeUnits: 10,
      residentialUnits: 12,
      lowIncomeFloorSpace: 8000,
      residentialFloorSpace: 9200,
    };
    expect(lowIncomePortionOf(units)).toBe(8333);
    const floor = {
      lowIncomeUnits: 9,
      residentialUnits: 10,
      lowIncomeFloorSpace: 6000,
      residentialFloorSpace: 8000,
    };
    expect(lowIncomePortionOf(floor)).toBe(7500);
  });

  it("is 0 with no residential units", () => {
    const empty = {
      lowIncomeUnits: 0,
      residentialUnits: 0,
      lowIncomeFloorSpace: 0,
      residentialFloorSpace: 0,
    };
    expect(lowIncomePortionOf(empty)).toBe(0);
  });
});

describe("Part III lines 16 to 20", () => {
  it("multiplies by the printed percentages and rounds each line to the nearest dollar", () => {
    expect(partIIIColumnOf(450000, 8333, 900)).toEqual({
      line16: 450000,
      line17: 8333,
      line18: 374985,
      line19: 900,
      line20: 33749,
    });
  });

  it("a full low-income building's qualified basis is its eligible basis", () => {
    expect(partIIIColumnOf(600000, 10000, 300).line18).toBe(600000);
  });
});

describe("line 2, one building's credit", () => {
  it("is the smaller of the certificate, the taxpayer certification and line 20", () => {
    expect(buildingCreditOf({ certificate: 36000, line20: 33749 })).toBe(33749);
    expect(buildingCreditOf({ certificate: 15000, line20: 16200 })).toBe(15000);
    expect(
      buildingCreditOf({
        taxpayerCertification: 12000,
        preliminaryReservationCap: 15000,
      }),
    ).toBe(12000);
    expect(buildingCreditOf({ certificate: 9000, taxpayerCertification: 8000 })).toBe(8000);
  });

  // 3521-F2: Part III line 20 alone cannot determine line 2 without CTCAC 3521A or taxpayer certification.
  it("waits when only Part III line 20 is given without a certificate or taxpayer certification (3521-F2)", () => {
    expect(buildingCreditOf({ line20: 45000 })).toBeUndefined();
  });

  // 3521-F3: taxpayer certification without CTCAC 3521A requires and is capped by the preliminary-reservation limit.
  it("requires and applies the preliminary-reservation cap on taxpayer certification without CTCAC 3521A (3521-F3)", () => {
    expect(buildingCreditOf({ taxpayerCertification: 120000 })).toBeUndefined();
    expect(buildingCreditOf({ taxpayerCertification: 120000, line20: 110000 })).toBeUndefined();
    expect(
      buildingCreditOf({
        taxpayerCertification: 120000,
        preliminaryReservationCap: 100000,
      }),
    ).toBe(100000);
    expect(
      buildingCreditOf({
        taxpayerCertification: 120000,
        preliminaryReservationCap: 100000,
        line20: 90000,
      }),
    ).toBe(90000);
    expect(
      buildingCreditOf({
        taxpayerCertification: 120000,
        preliminaryReservationCap: 100000,
        line20: 110000,
      }),
    ).toBe(100000);
  });

  it("has no amount with nothing stated", () => {
    expect(buildingCreditOf({})).toBeUndefined();
  });

  it("adds the buildings, blank with none", () => {
    expect(line2Of([33749, 15000])).toBe(48749);
    expect(line2Of([])).toBeUndefined();
  });
});

describe("lines 3 to 13", () => {
  it("line 3 adds column (d); blank with no K-1", () => {
    expect(columnDOf([2400, 600])).toBe(3000);
    expect(columnDOf([])).toBeUndefined();
    expect(line3Of([2400, undefined, 5300])).toBe(7700);
    expect(line3Of([undefined, undefined, undefined])).toBeUndefined();
  });

  it("line 4 adds lines 2 and 3, a blank counting 0", () => {
    expect(line4Of(48749, 8851)).toBe(57600);
    expect(line4Of(undefined, 2500)).toBe(2500);
    expect(line4Of(undefined, undefined)).toBe(0);
  });

  it("line 6 is line 4 less line 5, never below 0", () => {
    expect(line6Of(57600, 56449)).toBe(1151);
    expect(line6Of(100, 100)).toBe(0);
  });

  it("line 9 adds lines 6 to 8; line 11 takes off line 10, 0 for an individual", () => {
    expect(line9Of(1151, 56449, 4000)).toBe(61600);
    expect(line11Of(61600, ALLOCATED_OR_ASSIGNED_BY_AN_INDIVIDUAL)).toBe(61600);
  });

  it("line 13 is line 11 less lines 12a and 12b, never below 0", () => {
    expect(line13Of(61600, 33596, 0)).toBe(28004);
    expect(line13Of(5500, 5500, 0)).toBe(0);
    expect(line13Of(100, 150, 0)).toBe(0);
  });
});

describe("printing", () => {
  it("prints percentages and the month placed in service", () => {
    expect(percentText(8333)).toBe("83.33%");
    expect(percentText(900)).toBe("9%");
    expect(percentText(355)).toBe("3.55%");
    expect(monthYearText("2023-06")).toBe("06/2023");
  });

  it("reads the year of a YYYY-MM month and refuses anything else", () => {
    expect(yearOfMonth("1989-12")).toBe(1989);
    expect(yearOfMonth("2023-13")).toBeUndefined();
    expect(yearOfMonth("June 2023")).toBeUndefined();
  });

  it("claims code 172", () => {
    expect(LOW_INCOME_HOUSING_CREDIT_CODE).toBe("172");
  });
});
