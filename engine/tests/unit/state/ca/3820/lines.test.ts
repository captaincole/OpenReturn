/*
 * FTB 3820 arithmetic: each published example of the 2025 instructions, then
 * limit tests that need no source.
 */

import { describe, expect, it } from "vitest";
import {
  claimedByForm,
  CREDIT_LIMIT,
  creditYearOpen,
  line1,
  line11,
  line4,
  line5,
  line6,
  line9,
  statedLine,
  worksheetIRow,
} from "../../../../../src/state/ca/3820/lines.js";

const row = (hours: number, wages: number, benefits: Partial<Record<string, number>> = {}) => ({
  hours,
  wages,
  healthInsurance: benefits.healthInsurance ?? 0,
  childcare: benefits.childcare ?? 0,
  retirement: benefits.retirement ?? 0,
});

/* Worksheet I Examples 1 and 2 (ca-3820-inst-2025::sec::example-1-and-example-2::b02 to ::b05). */
describe("ca-3820-inst-2025 Worksheet I examples", () => {
  it("Example 1, Employee A: two 2025 rows", () => {
    const january = worksheetIRow(row(300, 7500, { healthInsurance: 500 }), 2025);
    expect(january.totalCompensation).toBe(8000);
    expect(january.perHour).toBeCloseTo(26.67, 2);
    expect(january.allowedHourly).toBeCloseTo(26.67, 2);
    expect(january.qualified).toBe(8000);
    const march = worksheetIRow(row(1500, 45000, { healthInsurance: 2500 }), 2025);
    expect(march.totalCompensation).toBe(47500);
    expect(march.perHour).toBeCloseTo(31.67, 2);
    expect(march.qualified).toBe(47500);
  });

  it("Example 2, Employee B: a fiscal year with a 2025 row and a 2026 row", () => {
    const fall = worksheetIRow(row(850, 20000, { healthInsurance: 2500 }), 2025);
    expect(fall.perHour).toBeCloseTo(26.47, 2);
    expect(fall.qualified).toBe(22500);
    const spring = worksheetIRow(row(1190, 28000, { healthInsurance: 3500 }), 2026);
    expect(spring.perHour).toBeCloseTo(26.47, 2);
    expect(spring.qualified).toBe(31500);
  });

  it("Line 1 of both examples: $109,500", () => {
    expect(line1([8000, 47500, 22500, 31500])).toBe(109500);
  });
});

/* General Information H, Examples 1 to 4 (ca-3820-inst-2025::sec::h-hrctc-calculation-examples::b01 to ::b08). */
describe("ca-3820-inst-2025 General Information H examples", () => {
  const MONTH_HOURS = 173.33;

  it("Example 1: $22.28 an hour and $500 a month of health insurance qualify ($25.16 an hour)", () => {
    const month = worksheetIRow(
      row(MONTH_HOURS, 22.28 * MONTH_HOURS, { healthInsurance: 500 }),
      2025,
    );
    expect(month.perHour).toBeCloseTo(25.16, 2);
    expect(month.qualified).toBeCloseTo(22.28 * MONTH_HOURS + 500, 6);
  });

  it("Example 2: $53.13 an hour with $1,000 of pension is $58.90; only $57.75 an hour qualifies", () => {
    const month = worksheetIRow(row(MONTH_HOURS, 53.13 * MONTH_HOURS, { retirement: 1000 }), 2025);
    expect(month.perHour).toBeCloseTo(58.9, 2);
    expect(month.allowedHourly).toBe(57.75);
    expect(month.qualified).toBeCloseTo(MONTH_HOURS * 57.75, 6);
  });

  it("Example 3: a wage of $61.88 an hour is over $57.75, so nothing qualifies", () => {
    const week = worksheetIRow(row(35, 61.88 * 35, { healthInsurance: 500 }), 2025);
    expect(week.allowedHourly).toBe(0);
    expect(week.qualified).toBe(0);
  });

  it("Example 4: a $60,000 salary for 35 hours a week, $750 a month of benefits, all qualifies", () => {
    const year = worksheetIRow(row(1820, 60000, { healthInsurance: 6000, retirement: 3000 }), 2025);
    expect(60000 / 1820).toBeCloseTo(32.97, 2);
    expect(9000 / 1820).toBeCloseTo(4.95, 2);
    expect(year.perHour).toBeCloseTo(37.91, 2);
    expect(year.qualified).toBe(69000);
  });
});

describe("FTB 3820 limits", () => {
  it("a total of exactly 150% of the minimum wage qualifies; a cent less does not", () => {
    expect(worksheetIRow(row(100, 2475), 2025).qualified).toBe(2475);
    expect(worksheetIRow(row(100, 2474), 2025).qualified).toBe(0);
    expect(worksheetIRow(row(100, 2534), 2026).qualified).toBe(0);
    expect(worksheetIRow(row(100, 2535), 2026).qualified).toBe(2535);
  });

  it("a wage of exactly $57.75 qualifies with its benefits capped; a cent more leaves nothing", () => {
    const atCap = worksheetIRow(row(100, 5775, { healthInsurance: 300 }), 2025);
    expect(atCap.allowedHourly).toBe(57.75);
    expect(atCap.qualified).toBe(5775);
    expect(worksheetIRow(row(100, 5776), 2025).qualified).toBe(0);
    expect(worksheetIRow(row(100, 5915), 2026).qualified).toBe(5915);
    expect(worksheetIRow(row(100, 5916), 2026).qualified).toBe(0);
  });

  it("column (k) is never more than column (h), nor than the hours times the cap", () => {
    for (const wages of [1000, 2475, 4000, 5775, 7000]) {
      for (const benefit of [0, 250, 1500]) {
        const result = worksheetIRow(row(100, wages, { healthInsurance: benefit }), 2025);
        expect(result.qualified).toBeLessThanOrEqual(result.totalCompensation);
        expect(result.qualified).toBeLessThanOrEqual(100 * 57.75 + 1e-9);
      }
    }
  });

  it("lines 4 to 6: the sum, 25% rounded to the dollar, at most $250,000", () => {
    expect(line4(245432, 38450, 12600)).toBe(296482);
    expect(line5(296482)).toBe(74121);
    expect(line6(74121)).toBe(74121);
    expect(line6(line5(1_000_000))).toBe(CREDIT_LIMIT);
    expect(line6(line5(1_000_004))).toBe(CREDIT_LIMIT);
    expect(line6(line5(999_996))).toBe(249_999);
  });

  it("lines 1 to 3 keep the cents of each amount and round only the total", () => {
    expect(line1([100.4, 100.4])).toBe(201);
    expect(statedLine(38450.25)).toBe(38450);
    expect(statedLine(-5)).toBe(0);
  });

  it("line 9 is lines 6 to 8; line 11 is line 9 less lines 10a to 10c, never below 0", () => {
    expect(line9(74121, 0, 4200)).toBe(78321);
    expect(line11(78321, 11213, 0, 0)).toBe(67108);
    expect(line11(100, 100, 0, 0)).toBe(0);
    expect(line11(100, 150, 0, 0)).toBe(0);
  });

  it("the return's credit goes to the forms in order, each up to its line 9", () => {
    expect(claimedByForm([78321, 3413], 11213)).toEqual([11213, 0]);
    expect(claimedByForm([1000, 3413], 2500)).toEqual([1000, 1500]);
    expect(claimedByForm([1000, 3413], 9000)).toEqual([1000, 3413]);
    const split = claimedByForm([500, 700, 900], 1300);
    expect(split.reduce((total, each) => total + each, 0)).toBe(1300);
  });

  it("the credit years are 2023 to 2027", () => {
    expect(creditYearOpen(2022)).toBe(false);
    expect(creditYearOpen(2023)).toBe(true);
    expect(creditYearOpen(2025)).toBe(true);
    expect(creditYearOpen(2027)).toBe(true);
    expect(creditYearOpen(2028)).toBe(false);
  });
});

describe("law audit: 3820-F2 (full-time 35 hr/wk, salaried Labor Code § 515, and CA withholding)", () => {
  it("excludes hourly rows averaging under 35 hours/week over the period", () => {
    // 20 hours/week for a 52-week year at $30/hr -> $31,200 wages, but part-time.
    const partTime = worksheetIRow({ ...row(1040, 31200), periodWeeks: 52 }, 2025);
    expect(partTime.allowedHourly).toBe(0);
    expect(partTime.qualified).toBe(0);

    // 1,819 hours over 52 weeks (34.98 hr/wk) fails; 1,820 hours (35.00 hr/wk) passes.
    const justUnder = worksheetIRow({ ...row(1819, 1819 * 30), periodWeeks: 52 }, 2025);
    expect(justUnder.qualified).toBe(0);

    const exact35 = worksheetIRow(
      { ...row(1820, 60000, { healthInsurance: 6000, retirement: 3000 }), periodWeeks: 52 },
      2025,
    );
    expect(exact35.qualified).toBe(69000);
  });

  it("allows salaried full-time employees (Labor Code § 515) even below 35 hours/week", () => {
    const salaried = worksheetIRow(
      { ...row(1560, 62400), periodWeeks: 52, salariedFullTime: true },
      2025,
    );
    expect(salaried.qualified).toBe(62400);
  });

  it("excludes rows not subject to California withholding (UIC Div. 6), even if salaried full-time", () => {
    const noWithholding = worksheetIRow(
      {
        ...row(2080, 62400),
        periodWeeks: 52,
        salariedFullTime: true,
        subjectToCaliforniaWithholding: false,
      },
      2025,
    );
    expect(noWithholding.allowedHourly).toBe(0);
    expect(noWithholding.qualified).toBe(0);
  });
});
