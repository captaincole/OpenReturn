/*
 * Form 8990's pure arithmetic (federal/8990/lines.ts, ati.ts). The published
 * examples with numbers are the regulations' (the instructions print none):
 * 26 CFR 1.163(j)-6(o)(4) Example 4 (a partner's excess business interest
 * expense treated as paid, and the partner's limit) and 1.163(j)-3(c)(4)
 * Example 4 (the limit, and the share of each source). The rest are limit
 * tests that need no source.
 */

import { describe, expect, it } from "vitest";
import {
  line22FromParts,
  tentativeSelfEmploymentDeduction,
} from "../../../../src/federal/8990/ati.js";
import {
  adjustedTaxableIncome,
  disallowedBySource,
  GROSS_RECEIPTS_TEST_2025,
  inProportion,
  isSmallBusinessTaxpayer,
  limitLines,
  nonbusinessIncomeLines,
  partnershipRow,
} from "../../../../src/federal/8990/lines.js";

describe("26 CFR 1.163(j)-6(o)(4), Example 4 (cfr-26-2025::sec::s1.163(j)-6::o-4-iii, ::o-4-iv)", () => {
  it("X treats $5 of its Year 1 excess business interest expense as paid: Schedule A column (h)", () => {
    const row = partnershipRow({
      currentExcessExpense: 0,
      priorCarryforward: 5,
      excessTaxableIncome: 50,
      excessInterestIncome: 10,
    });
    expect(row).toMatchObject({ totalExcessExpense: 5, treatedAsPaid: 5, carryforward: 0 });
  });

  it("X's limit is $55 and all $25 of its interest is deductible", () => {
    const lines = limitLines({
      line1: 20,
      line2: 0,
      line3: 5,
      line4: 0,
      line22: 150,
      line23: 0,
      line24: 10,
    });
    expect(lines).toMatchObject({ line5: 25, line26: 45, line29: 55, line30: 25, line31: 0 });
  });

  it("Y's limit is $25 and $20 is carried to Year 3", () => {
    const lines = limitLines({
      line1: 20,
      line2: 20,
      line3: 5,
      line4: 0,
      line22: 50,
      line23: 0,
      line24: 10,
    });
    expect(lines).toMatchObject({ line5: 45, line26: 15, line29: 25, line30: 25, line31: 20 });
  });
});

describe("26 CFR 1.163(j)-3(c)(4), Example 4 (cfr-26-2025::sec::s1.163(j)-3::c-4-ii)", () => {
  it("ATI of $1,000x limits $1,000x of interest to $300x; $700x carries forward", () => {
    const lines = limitLines({
      line1: 1000,
      line2: 0,
      line3: 0,
      line4: 0,
      line22: 1000,
      line23: 0,
      line24: 0,
    });
    expect(lines).toMatchObject({ line26: 300, line30: 300, line31: 700 });
  });

  it("the allowed $300x is shared 90% and 10% between the two activities", () => {
    expect(inProportion(300, [900, 100])).toEqual([270, 30]);
    expect(disallowedBySource(700, 0, [900, 100]).currentDisallowed).toEqual([630, 70]);
  });
});

describe("the limit", () => {
  const base = {
    line1: 100000,
    line2: 30000,
    line3: 0,
    line4: 5000,
    line22: 200000,
    line23: 2000,
    line24: 1000,
  };

  it("never allows more than line 5, and line 31 is line 5 less line 29, never below 0", () => {
    for (const line22 of [0, 100000, 300000, 1000000]) {
      const lines = limitLines({ ...base, line22 });
      expect(lines.line30).toBeLessThanOrEqual(lines.line5);
      expect(lines.line31).toBe(Math.max(0, lines.line5 - lines.line29));
      expect(lines.line30 + lines.line31).toBe(lines.line5);
    }
  });

  it("rounds 30% of line 22 to the nearest dollar", () => {
    expect(limitLines({ ...base, line22: 1001 }).line26).toBe(300);
    expect(limitLines({ ...base, line22: 1005 }).line26).toBe(302);
  });

  it("allows floor plan interest in full: line 28 adds it to the limit", () => {
    const lines = limitLines({ ...base, line1: 0, line2: 0, line22: 0, line23: 0, line24: 0 });
    expect(lines).toMatchObject({ line5: 5000, line29: 5000, line30: 5000, line31: 0 });
  });

  it("takes line 31 out of last year's carryforward first, then this year's interest by source", () => {
    expect(disallowedBySource(20000, 30000, [60000, 40000])).toEqual({
      carryforwardAllowed: 10000,
      currentDisallowed: [0, 0],
    });
    expect(disallowedBySource(50000, 30000, [60000, 40000])).toEqual({
      carryforwardAllowed: 0,
      currentDisallowed: [12000, 8000],
    });
  });

  it("shares always add to the amount split", () => {
    for (const amount of [1, 7, 1001, 736135]) {
      const shares = inProportion(amount, [1200000, 4200000, 3]);
      expect(shares.reduce((total, share) => total + share, 0)).toBe(amount);
    }
    expect(inProportion(100, [0, 0])).toEqual([0, 0]);
  });
});

describe("the small business test (irs-8990-inst-2025::sec::who-must-file::b06, ::b07)", () => {
  it("meets the test at $31 million or less, and not one dollar above", () => {
    expect(isSmallBusinessTaxpayer(false, GROSS_RECEIPTS_TEST_2025)).toBe(true);
    expect(isSmallBusinessTaxpayer(false, GROSS_RECEIPTS_TEST_2025 + 1)).toBe(false);
  });

  it("a tax shelter is never a small business taxpayer; a missing answer leaves it open", () => {
    expect(isSmallBusinessTaxpayer(true, undefined)).toBe(false);
    expect(isSmallBusinessTaxpayer(false, undefined)).toBeUndefined();
    expect(isSmallBusinessTaxpayer(undefined, 1000)).toBeUndefined();
  });
});

describe("Schedule A column (h)", () => {
  it("is the smaller of column (e) and columns (f) plus (g); column (i) is the rest", () => {
    const capped = partnershipRow({
      currentExcessExpense: 0,
      priorCarryforward: 40000,
      excessTaxableIncome: 25000,
      excessInterestIncome: 5000,
    });
    expect(capped).toMatchObject({ treatedAsPaid: 30000, carryforward: 10000 });
    const none = partnershipRow({
      currentExcessExpense: 90000,
      priorCarryforward: 60000,
      excessTaxableIncome: 0,
      excessInterestIncome: 0,
    });
    expect(none).toMatchObject({
      totalExcessExpense: 150000,
      treatedAsPaid: 0,
      carryforward: 150000,
    });
  });
});

describe("Section II", () => {
  it("line 22 is lines 6 plus 16 less 21, never below 0", () => {
    expect(adjustedTaxableIncome(9079964, 8560928, 215000)).toBe(17425892);
    expect(adjustedTaxableIncome(1000, 0, 5000)).toBe(0);
  });

  it("line 17 is what lines 18 to 20 leave of line 21; a part below 0 moves to line 7", () => {
    expect(
      nonbusinessIncomeLines(9079964, { line7: 15750, line16: 8560928 }, 190000, 17425892),
    ).toEqual({
      line7: 15750,
      line16: 8560928,
      line17: 25000,
      line21: 215000,
    });
    expect(nonbusinessIncomeLines(100, { line7: 50, line16: 1000 }, 300, 900)).toEqual({
      line7: 150,
      line16: 1100,
      line17: 0,
      line21: 300,
    });
  });

  it("line 22 from the business parts: interest other than floor plan and depreciation added back, business interest income out", () => {
    const part = {
      kind: "business" as const,
      key: "business.a",
      tentativeProfit: 3450000,
      selfEmploymentEarnings: 3450000,
      mortgageInterest: 1200000,
      otherInterest: 4800000,
      floorPlanInterest: 600000,
      depreciationAmortizationDepletion: 6000000,
      businessInterestIncome: 150000,
    };
    expect(line22FromParts([part], 57116, 320000)).toBe(14962884);
  });
});

describe("the self-employment tax deduction in tentative taxable income (Schedule SE lines 3 to 13)", () => {
  it("takes the social security part up to the wage base and the Medicare part on all of it", () => {
    // 3,450,000 × 92.35% = 3,186,075; 176,100 × 12.4% = 21,836; 3,186,075 × 2.9% = 92,396; half of 114,232.
    expect(tentativeSelfEmploymentDeduction(3450000, 0)).toBe(57116);
  });

  it("takes no social security part when the W-2 wages reach the wage base", () => {
    // 100,000 × 92.35% = 92,350; × 2.9% = 2,678; half is 1,339.
    expect(tentativeSelfEmploymentDeduction(100000, 200000)).toBe(1339);
  });

  it("is 0 under $400 of net earnings", () => {
    expect(tentativeSelfEmploymentDeduction(430, 0)).toBe(0);
  });
});
