import { describe, expect, it } from "vitest";
import type {
  PriorYearForm1040FactValue,
  PriorYearForm540FactValue,
  PriorYearSchedule2FactValue,
  PriorYearSchedule3FactValue,
  PriorYearScheduleDFactValue,
} from "../../../../src/facts/index.js";
import {
  computeCapitalLossCarryoverFrom2024,
  computePriorYearCaTax,
  computePriorYearFederalTax,
} from "../../../../src/worksheets/priorYear/index.js";

describe("computePriorYearFederalTax (Form 2210 line 8)", () => {
  it("adds 1040 line 22 and included Schedule 2 lines, excluding 5/6/13/17b/17k, and subtracts refundable credits", () => {
    const form1040: PriorYearForm1040FactValue = {
      returnYear: 2024,
      filingStatus: "married_filing_jointly",
      lines: {
        line11: 481_105,
        line22: 91_836,
        line23: 24_186,
        line24: 116_022,
        line27: 0,
        line28: 500,
        line29: 250,
      },
    };
    const schedule2: PriorYearSchedule2FactValue = {
      returnYear: 2024,
      line4: 15_000,
      line5: 999, // excluded
      line6: 888, // excluded
      line10: 500, // 2024 first-time homebuyer repayment IS included in 2024 Form 2210 line 8
      line11: 2_500,
      line12: 6_000,
      line13: 777, // excluded
      line17b: 666, // excluded
      line17k: 116, // excluded
      line17l: 186, // included
    };
    const schedule3: PriorYearSchedule3FactValue = {
      returnYear: 2024,
      line9: 1_000,
      line12: 100,
      line13d: 50,
    };

    const result = computePriorYearFederalTax(form1040, schedule2, schedule3);
    /* 91,836 + (15,000 + 500 + 2,500 + 6,000 + 186) - (500 + 250 + 1,000 + 100 + 50) = 114,122 */
    expect(result).toEqual({ tax: 114_122, approximate: false });
  });

  it("warns and falls back to line 24 when line 23 > 0 without Schedule 2", () => {
    const form1040: PriorYearForm1040FactValue = {
      returnYear: 2024,
      lines: { line22: 91_836, line23: 24_186, line24: 116_022 },
    };
    const result = computePriorYearFederalTax(form1040);
    expect(result.tax).toBe(116_022);
    expect(result.approximate).toBe(true);
    expect(result.warning).toContain("Schedule 2");
  });

  it("uses line 22 cleanly without warning when line 23 is 0 or absent", () => {
    const form1040: PriorYearForm1040FactValue = {
      returnYear: 2024,
      lines: { line22: 18_400 },
    };
    expect(computePriorYearFederalTax(form1040)).toEqual({ tax: 18_400, approximate: false });
  });
});

describe("computePriorYearCaTax (FTB 5805 line 5)", () => {
  it("computes lines 48 + 61 + 62 + 63(§453A) - 34", () => {
    const form540: PriorYearForm540FactValue = {
      returnYear: 2024,
      returnForm: "540",
      lines: {
        line17: 350_000,
        line34: 400,
        line48: 25_000,
        line61: 1_200,
        line62: 500,
        line63: 900,
        line63Section453AInterest: 200,
        line64: 27_600,
      },
    };
    expect(computePriorYearCaTax(form540)).toEqual({ tax: 26_500, approximate: false });
  });

  it("falls back to line 64 minus line 34 with a warning when line 48 is missing", () => {
    const form540: PriorYearForm540FactValue = {
      returnYear: 2024,
      returnForm: "540",
      lines: { line34: 100, line64: 12_500 },
    };
    const result = computePriorYearCaTax(form540);
    expect(result.tax).toBe(12_400);
    expect(result.approximate).toBe(true);
    expect(result.warning).toBeDefined();
  });
});

describe("computeCapitalLossCarryoverFrom2024 (Schedule D worksheet)", () => {
  it("computes mixed short-term and long-term carryover from 2024 lines", () => {
    const form1040: PriorYearForm1040FactValue = {
      returnYear: 2024,
      lines: { line15: 200_000 },
    };
    const scheduleD: PriorYearScheduleDFactValue = {
      returnYear: 2024,
      line7: -5_000,
      line15: -10_000,
      line16: -15_000,
      line21: -3_000,
    };
    /* Line 4 = 3,000; ST carryover = 5,000 - 3,000 = 2,000; LT carryover = 10,000 - 0 = 10,000. */
    expect(computeCapitalLossCarryoverFrom2024(form1040, scheduleD)).toEqual({
      shortTerm: 2_000,
      longTerm: 10_000,
      source: "computed",
    });
  });

  it("offsets ST gain against LT loss and applies remaining $3,000 cap to LT", () => {
    const form1040: PriorYearForm1040FactValue = {
      returnYear: 2024,
      lines: { line15: 100_000 },
    };
    const scheduleD: PriorYearScheduleDFactValue = {
      returnYear: 2024,
      line7: 4_000,
      line15: -12_000,
      line16: -8_000,
      line21: -3_000,
    };
    /* Line 4 = 3,000; ST = 0; LT = 12,000 - (4,000 + 3,000) = 5,000. */
    expect(computeCapitalLossCarryoverFrom2024(form1040, scheduleD)).toEqual({
      shortTerm: 0,
      longTerm: 5_000,
      source: "computed",
    });
  });

  it("handles negative 2024 taxable income so unused portion of $3,000 loss also carries over", () => {
    const form1040: PriorYearForm1040FactValue = {
      returnYear: 2024,
      lines: { line15: -2_000 },
    };
    const scheduleD: PriorYearScheduleDFactValue = {
      returnYear: 2024,
      line7: 0,
      line15: -8_000,
      line16: -8_000,
      line21: -3_000,
    };
    /* Line 3 = max(0, -2,000 + 3,000) = 1,000; Line 4 = 1,000; LT carryover = 8,000 - 1,000 = 7,000. */
    expect(computeCapitalLossCarryoverFrom2024(form1040, scheduleD)).toEqual({
      shortTerm: 0,
      longTerm: 7_000,
      source: "computed",
    });
  });

  it("marks verified when printed preparer worksheet matches computed lines", () => {
    const form1040: PriorYearForm1040FactValue = { returnYear: 2024, lines: { line15: 150_000 } };
    const scheduleD: PriorYearScheduleDFactValue = {
      returnYear: 2024,
      line7: -5_000,
      line15: -10_000,
      line16: -15_000,
      line21: -3_000,
      printedCarryover: { shortTerm: 2_000, longTerm: 10_000 },
    };
    expect(computeCapitalLossCarryoverFrom2024(form1040, scheduleD)).toEqual({
      shortTerm: 2_000,
      longTerm: 10_000,
      source: "verified",
    });
  });

  it("flags a discrepancy warning when printed worksheet differs from computed lines", () => {
    const form1040: PriorYearForm1040FactValue = { returnYear: 2024, lines: { line15: 150_000 } };
    const scheduleD: PriorYearScheduleDFactValue = {
      returnYear: 2024,
      line7: -5_000,
      line15: -10_000,
      line16: -15_000,
      line21: -3_000,
      printedCarryover: { shortTerm: 2_500, longTerm: 10_000 },
    };
    const result = computeCapitalLossCarryoverFrom2024(form1040, scheduleD);
    expect(result.shortTerm).toBe(2_500);
    expect(result.source).toBe("printed");
    expect(result.warning).toContain("ST $2500");
  });

  it("returns none when 2024 Schedule D had a net gain", () => {
    const form1040: PriorYearForm1040FactValue = { returnYear: 2024, lines: { line15: 432_413 } };
    const scheduleD: PriorYearScheduleDFactValue = {
      returnYear: 2024,
      line7: 0,
      line15: 9_384,
      line16: 9_384,
    };
    expect(computeCapitalLossCarryoverFrom2024(form1040, scheduleD)).toEqual({
      shortTerm: 0,
      longTerm: 0,
      source: "none",
    });
  });
});
