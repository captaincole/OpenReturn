/*
 * Schedule 1-A Parts II to IV, the arithmetic (src/federal/schedule-1-a/lines.ts):
 * every numeric example of the 2025 Form 1040 instructions for these parts,
 * then the limits, thresholds and step rounding the form prints.
 */

import { describe, expect, it } from "vitest";
import {
  businessTipsAllowed,
  carLoanRow,
  carLoanRule,
  employeeTipLines,
  line5BusinessTips,
  netIncomeLimit,
  overtimeRule,
  overtimeTotal,
  phaseOut,
  phaseOutSteps,
  qualifiedOvertime,
  tipsRule,
} from "../../../../src/federal/schedule-1-a/lines.js";

describe("qualified tips of an employee (irs-1040-inst-2025::sec::qualified-tips)", () => {
  it("Example 1 (b11): a server with one employer and $18,000 in W-2 box 7 enters $18,000 on lines 4a and 4c", () => {
    expect(employeeTipLines([{ reported: 18000, form4137: 0 }])).toEqual({
      line4a: 18000,
      line4b: 0,
      line4c: 18000,
    });
  });

  it("Example 2 (b12): $20,000 on Forms 4070 plus $4,000 on Form 4137: column (c) is $24,000, the larger", () => {
    expect(employeeTipLines([{ reported: 20000, form4137: 24000 }])).toEqual({
      line4a: 20000,
      line4b: 24000,
      line4c: 24000,
    });
  });

  it("more than one employer: 4a and 4b are -0-, 4c adds the greater column of each (line-4c-2::b01)", () => {
    const lines = employeeTipLines([
      { reported: 9400, form4137: 12650.4 },
      { reported: 3050, form4137: 0 },
    ]);
    expect(lines).toEqual({ line4a: 0, line4b: 0, line4c: 15700 });
  });

  it("no employee tips: no lines", () => {
    expect(employeeTipLines([])).toBeUndefined();
  });
});

describe("qualified tips of a business (irs-1040-inst-2025::sec::line-5)", () => {
  const tutoring = { netProfit: 4500, otherDeductions: 0, tips: 500 };
  const rideshare = { netProfit: 1000, otherDeductions: 0, tips: 1800 };

  it("Example 1 (b04): tutoring, $5,000 gross less $500 of expenses: the limit is $4,500 and line 5 is $500", () => {
    expect(netIncomeLimit(tutoring)).toBe(4500);
    expect(line5BusinessTips([tutoring])).toBe(500);
  });

  it("Example 2 (b04, b05): rideshare, $15,000 gross less $14,000: line 5 is $1,000, not the $1,800 of tips", () => {
    expect(netIncomeLimit(rideshare)).toBe(1000);
    expect(line5BusinessTips([rideshare])).toBe(1000);
  });

  it("Example 3 (b05): both businesses: line 5 is $1,500", () => {
    expect(line5BusinessTips([tutoring, rideshare])).toBe(1500);
  });

  it("a tour guide's $7,000 of logged tips on a $55,000 Form 1099-K (qualified-tips::b14): line 5 is $7,000", () => {
    expect(line5BusinessTips([{ netProfit: 55000, otherDeductions: 0, tips: 7000 }])).toBe(7000);
  });

  it("the deductible part of self-employment tax lowers the limit (b03), never below zero", () => {
    expect(netIncomeLimit({ netProfit: 3000, otherDeductions: 212, tips: 3000 })).toBe(2788);
    expect(businessTipsAllowed({ netProfit: 3000, otherDeductions: 212, tips: 3000 })).toBe(2788);
    expect(businessTipsAllowed({ netProfit: -2000, otherDeductions: 0, tips: 900 })).toBe(0);
  });

  it("no business tips: no line 5", () => {
    expect(line5BusinessTips([])).toBeUndefined();
  });
});

describe("qualified overtime (irs-1040-inst-2025::sec::part-iii)", () => {
  it("Example 1 (b09): $15,000 for overtime hours at time-and-a-half: $5,000", () => {
    expect(
      qualifiedOvertime({ method: "overtime_pay", overtimePay: 15000, rateMultiple: 1.5 }),
    ).toBe(5000);
  });

  it("Example 2 (b10): double time, $10,000 of premium over the regular wages: $5,000", () => {
    expect(
      qualifiedOvertime({ method: "pay_over_regular", payOverRegular: 10000, rateMultiple: 2 }),
    ).toBe(5000);
  });

  it("Example 3 (b10, b11): double time, $20,000 for the overtime hours: $5,000", () => {
    expect(qualifiedOvertime({ method: "overtime_pay", overtimePay: 20000, rateMultiple: 2 })).toBe(
      5000,
    );
  });

  it("Example 4 (b11, b12): law enforcement, $15,000 on a 14-day work period: $5,000", () => {
    expect(
      qualifiedOvertime({ method: "overtime_pay", overtimePay: 15000, rateMultiple: 1.5 }),
    ).toBe(5000);
  });

  it("Example 5 (b12): $4,500 for compensatory time at one and one-half hours: $1,500", () => {
    expect(
      qualifiedOvertime({ method: "overtime_pay", overtimePay: 4500, rateMultiple: 1.5 }),
    ).toBe(1500);
  });

  it("method 1 (b06): the FLSA Overtime Premium a statement shows is the amount", () => {
    expect(qualifiedOvertime({ method: "premium", flsaPremium: 3210.55 })).toBe(3210.55);
  });

  it("a multiple that cannot divide waits for an answer", () => {
    expect(
      qualifiedOvertime({ method: "pay_over_regular", payOverRegular: 100, rateMultiple: 1 }),
    ).toBeUndefined();
    expect(
      qualifiedOvertime({ method: "overtime_pay", overtimePay: 100, rateMultiple: 0 }),
    ).toBeUndefined();
  });

  it("lines 14a and 14b add each employer's or payor's amount and round once", () => {
    expect(overtimeTotal([5000.4, 1500.3])).toBe(6501);
    expect(overtimeTotal([5000.4, 1500.05])).toBe(6500);
    expect(overtimeTotal([])).toBeUndefined();
  });
});

describe("the step rounding of lines 11, 19 and 28 (the form's own examples)", () => {
  it("lines 11 and 19 decrease 1.5 to 1 and 0.05 to 0", () => {
    expect(phaseOutSteps(1500, "down")).toBe(1);
    expect(phaseOutSteps(50, "down")).toBe(0);
  });

  it("line 28 increases 1.5 to 2 and 0.05 to 1", () => {
    expect(phaseOutSteps(1500, "up")).toBe(2);
    expect(phaseOutSteps(50, "up")).toBe(1);
  });
});

describe("Part II phase-out (lines 7 to 13)", () => {
  it("the $25,000 limit is the same for every filing status (part-ii::b03)", () => {
    expect(tipsRule(false).limit).toBe(25000);
    expect(tipsRule(true).limit).toBe(25000);
    expect([tipsRule(false).threshold, tipsRule(true).threshold]).toEqual([150000, 300000]);
  });

  it("MAGI at the threshold: no reduction, lines 11 and 12 blank, line 13 is line 7", () => {
    expect(phaseOut(18000, 150000, tipsRule(false))).toEqual({
      capped: 18000,
      magi: 150000,
      threshold: 150000,
      excess: 0,
      deduction: 18000,
    });
  });

  it("MAGI under the threshold prints the excess as figured", () => {
    expect(phaseOut(18000, 120000, tipsRule(false)).excess).toBe(-30000);
  });

  it("$999 over: line 11 is 0 and line 12 is 0", () => {
    const lines = phaseOut(18000, 150999, tipsRule(false));
    expect([lines.steps, lines.reduction, lines.deduction]).toEqual([0, 0, 18000]);
  });

  it("$1,000 over: $100 less", () => {
    expect(phaseOut(18000, 151000, tipsRule(false)).deduction).toBe(17900);
  });

  it("the full $25,000 is gone at $250,000 over, and line 13 is never below 0", () => {
    expect(phaseOut(30000, 399999, tipsRule(false)).deduction).toBe(100);
    expect(phaseOut(30000, 400000, tipsRule(false)).deduction).toBe(0);
    expect(phaseOut(30000, 900000, tipsRule(false)).deduction).toBe(0);
  });

  it("the deduction is never more than line 7", () => {
    for (const magi of [0, 100000, 310000]) {
      const lines = phaseOut(26621, magi, tipsRule(true));
      expect(lines.deduction).toBeLessThanOrEqual(lines.capped);
      expect(lines.capped).toBe(25000);
    }
  });
});

describe("Part III phase-out (lines 15 to 21)", () => {
  it("the limit is $12,500, $25,000 joint (part-iii::b02)", () => {
    expect(phaseOut(14000, 90000, overtimeRule(false)).capped).toBe(12500);
    expect(phaseOut(30000, 90000, overtimeRule(true)).capped).toBe(25000);
  });

  it("thresholds $150,000 and $300,000; $100 for each full $1,000 over", () => {
    expect(phaseOut(10000, 162500, overtimeRule(false))).toMatchObject({
      steps: 12,
      reduction: 1200,
      deduction: 8800,
    });
    expect(phaseOut(10000, 302500, overtimeRule(true))).toMatchObject({
      steps: 2,
      reduction: 200,
      deduction: 9800,
    });
  });
});

describe("Part IV (lines 22 to 30)", () => {
  it("column (iii) is the interest paid less column (ii) (line-22-2::b01)", () => {
    expect(carLoanRow("VIN", 2450.76, 612.69)).toEqual({
      vin: "VIN",
      deductedElsewhere: 613,
      schedule1A: 1838,
    });
    expect(carLoanRow("VIN", 3120.4)).toEqual({
      vin: "VIN",
      deductedElsewhere: undefined,
      schedule1A: 3120,
    });
    expect(carLoanRow("VIN", 500, 900).schedule1A).toBe(0);
  });

  it("the limit is $10,000; thresholds $100,000 ($200,000 joint, part-iv::b02)", () => {
    expect(phaseOut(12400, 80000, carLoanRule(false)).deduction).toBe(10000);
    expect([carLoanRule(false).threshold, carLoanRule(true).threshold]).toEqual([100000, 200000]);
  });

  it("$200 for each $1,000 or part over: $1 over takes $200", () => {
    expect(phaseOut(4958, 100001, carLoanRule(false))).toMatchObject({
      steps: 1,
      reduction: 200,
      deduction: 4758,
    });
    expect(phaseOut(4958, 101000, carLoanRule(false))).toMatchObject({ steps: 1, deduction: 4758 });
    expect(phaseOut(4958, 101001, carLoanRule(false))).toMatchObject({ steps: 2, deduction: 4558 });
  });

  it("the full $10,000 is gone at $50,000 over", () => {
    expect(phaseOut(10000, 249000, carLoanRule(true)).deduction).toBe(200);
    expect(phaseOut(10000, 250000, carLoanRule(true)).deduction).toBe(0);
  });

  it("MAGI at or under the threshold: line 30 is line 24 (line-27::b01)", () => {
    expect(phaseOut(4958, 200000, carLoanRule(true))).toEqual({
      capped: 4958,
      magi: 200000,
      threshold: 200000,
      excess: 0,
      deduction: 4958,
    });
  });
});
