/*
 * Form 5074's arithmetic. The instructions publish no example with numbers
 * (and Pub. 570 has none for Form 5074), so these are limit tests: totals
 * equal their parts, each threshold edge, the fraction kept from 0 to 1.
 */

import { describe, expect, it } from "vitest";
import {
  AGI_THRESHOLD,
  TERRITORY_GROSS_INCOME_THRESHOLD,
  hasOmittedGrossIncome,
  hasSelfEmploymentLines,
  line29,
  line30,
  meetsAgiTest,
  meetsGrossIncomeTest,
  partIIILines,
  partILines,
  territoryCompensation,
  territoryFraction,
  territoryGrossIncome,
  territoryShare,
} from "../../../../src/federal/5074/lines.js";

describe("Form 5074 Part I", () => {
  it("rounds each line and line 16 adds the rounded lines", () => {
    const lines = partILines({
      wages: 16000.49,
      interest: 640.5,
      business: { amount: -1200.4 },
      otherIncome: [
        { description: "Prize", amount: 300.3 },
        { description: "Jury duty", amount: 100.3 },
      ],
    });
    expect(lines.line1).toBe(16000);
    expect(lines.line2).toBe(641);
    expect(lines.line6).toBe(-1200);
    // Line 15 keeps the cents while adding: 400.60 rounds to 401.
    expect(lines.line15).toBe(401);
    expect(lines.line16).toBe(16000 + 641 - 1200 + 401);
  });

  it("is blank with no amount", () => {
    const lines = partILines({});
    expect(lines.line1).toBeUndefined();
    expect(lines.line16).toBeUndefined();
  });

  it("line 16 is the sum of lines 1 to 15", () => {
    const lines = partILines({
      wages: 1,
      interest: 2,
      dividends: 3,
      taxableRefunds: 4,
      alimonyReceived: 5,
      business: { amount: 6 },
      capitalGain: { amount: 7 },
      otherGains: { amount: 8 },
      iraDistributions: 9,
      pensionsAndAnnuities: 10,
      rentalAndPassThrough: { amount: 11 },
      farm: { amount: 12 },
      unemployment: 13,
      socialSecurity: 14,
      otherIncome: [{ description: "Other", amount: 15 }],
    });
    expect(lines.line16).toBe(120);
  });
});

describe("Form 5074 Part III", () => {
  it("line 35 adds lines 31 to 34", () => {
    const lines = partIIILines({
      estimatedTaxPayments: 500,
      civilianGovernmentWithholding: 1200.6,
      armedForcesWithholding: 300,
      otherWithholding: 75.2,
    });
    expect(lines).toEqual({ line31: 500, line32: 1201, line33: 300, line34: 75, line35: 2076 });
  });

  it("is blank with no payment", () => {
    expect(partIIILines({}).line35).toBeUndefined();
  });
});

describe("Form 5074 who files: the two tests", () => {
  it("the AGI test is $50,000 or more", () => {
    expect(meetsAgiTest(AGI_THRESHOLD)).toBe(true);
    expect(meetsAgiTest(AGI_THRESHOLD - 1)).toBe(false);
  });

  it("the gross income test is $5,000 or more", () => {
    expect(meetsGrossIncomeTest(TERRITORY_GROSS_INCOME_THRESHOLD)).toBe(true);
    expect(meetsGrossIncomeTest(TERRITORY_GROSS_INCOME_THRESHOLD - 1)).toBe(false);
  });

  it("gross income counts a business's receipts, not its net loss", () => {
    const gross = territoryGrossIncome({
      wages: 1000,
      business: { amount: -2000, grossIncome: 6000 },
      capitalGain: { amount: 500 },
      otherIncome: [{ description: "Prize", amount: 200 }],
    });
    expect(gross).toBe(1000 + 6000 + 500 + 200);
  });

  it("a net loss with no stated gross income adds nothing", () => {
    expect(territoryGrossIncome({ farm: { amount: -3000 } })).toBe(0);
  });

  it("lines 21 to 23 need the self-employment income when line 6 or 12 has an amount", () => {
    expect(hasSelfEmploymentLines({ business: { amount: 100 } })).toBe(true);
    expect(hasSelfEmploymentLines({ farm: { amount: -100 } })).toBe(true);
    expect(hasSelfEmploymentLines({ wages: 100 })).toBe(false);
  });

  it("detects omitted grossIncome on any net-income entry", () => {
    expect(hasOmittedGrossIncome({ business: { amount: 2000 } })).toBe(true);
    expect(hasOmittedGrossIncome({ capitalGain: { amount: 500 } })).toBe(true);
    expect(hasOmittedGrossIncome({ otherGains: { amount: -200 } })).toBe(true);
    expect(hasOmittedGrossIncome({ rentalAndPassThrough: { amount: 1000 } })).toBe(true);
    expect(hasOmittedGrossIncome({ farm: { amount: 0 } })).toBe(true);
    expect(
      hasOmittedGrossIncome({
        wages: 3000,
        business: { amount: 2000, grossIncome: 4000 },
        capitalGain: { amount: -500, grossIncome: 0 },
      }),
    ).toBe(false);
  });
});

describe("Form 5074 the territory's fraction (lines 21 to 25)", () => {
  it("divides the part by the whole", () => {
    expect(territoryFraction(10400, 26000)).toBeCloseTo(0.4, 10);
  });

  it("is never more than 1 or below 0", () => {
    expect(territoryFraction(30000, 26000)).toBe(1);
    expect(territoryFraction(-500, 26000)).toBe(0);
  });

  it("is 0 when the whole is 0 or less", () => {
    expect(territoryFraction(1000, 0)).toBe(0);
    expect(territoryFraction(1000, -400)).toBe(0);
  });

  it("the share rounds to the nearest dollar and is never more than the deduction", () => {
    expect(territoryShare(1837, 0.4)).toBe(735);
    expect(territoryShare(1837, 1)).toBe(1837);
  });

  it("the territory's compensation adds wages, alimony and its part of the earnings", () => {
    expect(territoryCompensation({ line1: 16000, line5: 4800 }, 24011 - 4837, 0)).toBe(20800);
    expect(territoryCompensation({}, 19174, 0.4)).toBeCloseTo(7669.6, 6);
    // A self-employment loss counts as 0, as on the IRA Deduction Worksheet.
    expect(territoryCompensation({ line1: 100 }, -5000, 1)).toBe(100);
  });
});

describe("Form 5074 lines 29 and 30", () => {
  it("line 29 adds its parts and is blank with none", () => {
    expect(line29([35, undefined, 1365])).toBe(1400);
    expect(line29([undefined, undefined])).toBeUndefined();
  });

  it("line 30 is line 16 less line 29", () => {
    expect(line30(23720, 1400)).toBe(22320);
    expect(line30(23720, undefined)).toBe(23720);
    expect(line30(undefined, 735)).toBe(-735);
    expect(line30(undefined, undefined)).toBeUndefined();
  });
});
