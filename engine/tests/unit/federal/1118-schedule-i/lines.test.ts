/*
 * The arithmetic of Schedule I (Form 1118). The published examples are in the
 * regulations (26 CFR 1.907(a)-1(d) and 1.907(f)-1(h)), at the 46% rate of
 * their years: the tests pass that rate, as the logic does not depend on the
 * year. The rest are limit tests that need no source.
 */

import { describe, expect, it } from "vitest";
import type { Form1118ScheduleIRow } from "../../../../src/facts/index.js";
import {
  HIGHEST_CORPORATE_RATE,
  partIIILines,
  partIILines,
  partILine,
  partITotals,
  taxableIncome,
  type PartILine,
} from "../../../../src/federal/1118-schedule-i/lines.js";

const RATE_1984 = 0.46;

/* A Totals line with only the two columns Part II reads. */
const totalsOf = (col10: number | undefined, col13: number | undefined): PartILine => ({
  ...partITotals([]),
  col10,
  col13,
});

describe("26 CFR 1.907(a)-1(d), Example 1 (cfr-26-2025::sec::s1.907(a)-1::d-ex1)", () => {
  it("FOGEI 20,000 and taxes 11,500 at 46%: limitation level 9,200, reduction 2,300", () => {
    const partII = partIILines(totalsOf(20_000, 11_500), undefined, RATE_1984);
    expect(partII).toEqual({ line1: 20_000, line2: 9_200, line3: 11_500, line4: 2_300 });
    expect(partIIILines(partII, undefined).line1).toBe(0);
  });
});

describe("26 CFR 1.907(f)-1(h), Example (cfr-26-2025::sec::s1.907(f)-1::h-ex1, ::h-ex1-p2)", () => {
  it("1983: FOGEI 15,000, taxes 7,500: limitation 6,900 and 600 unused", () => {
    const partII = partIILines(totalsOf(15_000, 7_500), undefined, RATE_1984);
    expect(partII.line2).toBe(6_900);
    expect(partII.line4).toBe(600);
    expect(partIIILines(partII, undefined)).toEqual({
      line1: 0,
      line2: undefined,
      line3: undefined,
    });
  });

  it("1984: taxes equal the limitation (9,200): no reduction and no excess limitation", () => {
    const partII = partIILines(totalsOf(20_000, 9_200), undefined, RATE_1984);
    expect(partII.line4).toBe(0);
    // The 1983 carryover of 600 waits: "the excess section 907(a) limitation for 1984 is zero".
    expect(partIIILines(partII, 600)).toEqual({ line1: 0, line2: undefined, line3: undefined });
  });

  it("1985: limitation 4,600 over taxes 4,200: 400 of the 600 carryover is used", () => {
    const partII = partIILines(totalsOf(10_000, 4_200), undefined, RATE_1984);
    expect(partII).toEqual({ line1: 10_000, line2: 4_600, line3: 4_200, line4: 0 });
    expect(partIIILines(partII, 600)).toEqual({ line1: 400, line2: 600, line3: 400 });
  });
});

describe("Part I", () => {
  const row: Form1118ScheduleIRow = {
    country: "NO",
    extractionIncome: 1_000.4,
    oilRelatedIncome: 200,
    inclusions: 300,
    otherIncome: 50.5,
    allocableDeductions: 400,
    apportionedDeductions: 25,
    taxesPaidOrAccrued: 300,
    taxesDeemedPaid: 45,
  };

  it("column 6 adds 2 to 5, 9 adds 7 and 8, 10 is 6 less 9, 13 adds 11 and 12, each box rounded", () => {
    expect(partILine(row)).toEqual({
      col2: 1_000,
      col3: 200,
      col4: 300,
      col5: 51,
      col6: 1_551,
      col7: 400,
      col8: 25,
      col9: 425,
      col10: 1_126,
      col11: 300,
      col12: 45,
      col13: 345,
    });
  });

  it("a line with only deductions shows the loss; a line with neither is blank", () => {
    expect(taxableIncome(undefined, 70)).toBe(-70);
    expect(taxableIncome(undefined, undefined)).toBeUndefined();
    expect(partILine({ country: "AO", taxesPaidOrAccrued: 10 }).col6).toBeUndefined();
  });

  it("the totals line adds each column, and a loss offsets income of another country", () => {
    const lines = [partILine(row), partILine({ country: "AO", allocableDeductions: 2_000 })];
    const totals = partITotals(lines);
    expect(totals.col10).toBe(1_126 - 2_000);
    expect(totals.col6).toBe(1_551);
    expect(totals.col9).toBe(2_425);
    expect(totals.col13).toBe(345);
    expect(totals.col12).toBe(45);
  });

  it("a column no line fills is blank on the totals line", () => {
    expect(partITotals([partILine({ country: "NO", extractionIncome: 5 })]).col4).toBeUndefined();
  });
});

describe("Part II", () => {
  it("uses 21%, the highest rate under section 11(b) (irs-1118-schi-form-2025::sec::line-2::b01)", () => {
    expect(HIGHEST_CORPORATE_RATE).toBe(0.21);
    expect(partIILines(totalsOf(4_500_001, 0), undefined).line2).toBe(945_000);
    expect(partIILines(totalsOf(4_500_003, 0), undefined).line2).toBe(945_001);
  });

  it("line 1 subtracts the section 907(c)(4) recapture from the total of column 10", () => {
    expect(partIILines(totalsOf(4_800_000, 2_010_000), 300_000)).toEqual({
      line1: 4_500_000,
      line2: 945_000,
      line3: 2_010_000,
      line4: 1_065_000,
    });
  });

  it("line 4 is 0 when the taxes are at or below the limit", () => {
    expect(partIILines(totalsOf(1_000_000, 210_000), undefined).line4).toBe(0);
    expect(partIILines(totalsOf(1_000_000, 100_000), undefined).line4).toBe(0);
    expect(partIILines(totalsOf(1_000_000, 210_001), undefined).line4).toBe(1);
  });

  it("DECISION 1118-schedule-i-1: a combined loss on line 1 makes line 2 0, so line 4 is all of line 3", () => {
    const partII = partIILines(totalsOf(-50_000, 30_000), undefined);
    expect(partII).toEqual({ line1: -50_000, line2: 0, line3: 30_000, line4: 30_000 });
    expect(partIILines(totalsOf(100_000, 30_000), 100_000).line4).toBe(30_000);
  });

  it("with no column 10 or 13 amounts every line is 0", () => {
    expect(partIILines(totalsOf(undefined, undefined), undefined)).toEqual({
      line1: 0,
      line2: 0,
      line3: 0,
      line4: 0,
    });
  });

  it("line 4 is never more than line 3 nor below 0", () => {
    for (const [col10, col13, recapture] of [
      [-1_000_000, 5, 0],
      [10, 1_000_000, 0],
      [500, 0, 900],
      [2_000_000, 300_000, 100_000],
    ]) {
      const { line3, line4 } = partIILines(totalsOf(col10, col13), recapture);
      expect(line4).toBeGreaterThanOrEqual(0);
      expect(line4).toBeLessThanOrEqual(line3);
    }
  });
});

describe("Part III", () => {
  const partII = partIILines(totalsOf(975_000, 180_000), undefined);

  it("line 1 is Part II line 2 less line 3; line 3 the smaller of lines 1 and 2", () => {
    expect(partII.line2).toBe(204_750);
    expect(partIIILines(partII, 40_000)).toEqual({ line1: 24_750, line2: 40_000, line3: 24_750 });
    expect(partIIILines(partII, 10_000)).toEqual({ line1: 24_750, line2: 10_000, line3: 10_000 });
  });

  it("with no carryover, lines 2 and 3 are blank", () => {
    expect(partIIILines(partII, undefined)).toEqual({
      line1: 24_750,
      line2: undefined,
      line3: undefined,
    });
  });

  it("line 3 equals line 1 when the carryover is exactly line 1", () => {
    expect(partIIILines(partII, 24_750).line3).toBe(24_750);
  });
});
