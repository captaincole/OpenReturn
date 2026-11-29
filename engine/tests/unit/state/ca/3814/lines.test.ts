/*
 * FTB 3814's arithmetic (lines.ts). No published example with numbers exists
 * for this form (QUESTIONS.md), so these are limit tests and the stated
 * rules of the instructions, each with its block id.
 */

import { describe, expect, it } from "vitest";
import {
  columnE,
  CREDIT_RATE,
  creditYearOpen,
  donatedInTaxYear,
  line2,
  line3,
  line4,
  line5,
  line7,
  partILine2,
  qualifiedValueOf,
} from "../../../../../src/state/ca/3814/lines.js";

describe("FTB 3814 qualified value (ca-3814-inst-2025::sec::c-qualifications::b01)", () => {
  it("own wholesale sales: the month's dollars over its units, times the quantity", () => {
    const valuation = {
      method: "own_wholesale_sales",
      wholesaleSalesDollars: 41600,
      wholesaleSalesUnits: 52000,
    } as const;
    expect(qualifiedValueOf(8000, valuation)).toBe(6400);
  });

  it("USDA market price: the regional price per unit times the quantity", () => {
    expect(qualifiedValueOf(4250, { method: "usda_market_price", marketPricePerUnit: 0.615 })).toBe(
      2613.75,
    );
  });

  it("certificate: the value the certificate prints, whatever the quantity", () => {
    expect(qualifiedValueOf(1800, { method: "certificate", qualifiedValue: 5382 })).toBe(5382);
  });

  it("no wholesale units in the month: no weighted average price", () => {
    const valuation = {
      method: "own_wholesale_sales",
      wholesaleSalesDollars: 0,
      wholesaleSalesUnits: 0,
    } as const;
    expect(qualifiedValueOf(100, valuation)).toBeUndefined();
  });

  it("a quantity of 0 has no value", () => {
    expect(qualifiedValueOf(0, { method: "usda_market_price", marketPricePerUnit: 3 })).toBe(0);
  });
});

describe("FTB 3814 Part I", () => {
  it("column (e) prints each row in whole dollars, never below 0", () => {
    expect(columnE(2613.75)).toBe(2614);
    expect(columnE(2613.49)).toBe(2613);
    expect(columnE(-5)).toBe(0);
  });

  it("line 2 adds the rows with their cents and rounds once", () => {
    // 0.40 + 0.40 + 0.40 = 1.20 → 1, though each row would print 0.
    expect(partILine2([0.4, 0.4, 0.4])).toBe(1);
    expect(partILine2([6400, 5070, 5520, 2613.75, 5382])).toBe(24986);
  });

  it("line 2 is the sum of its parts when the rows are whole dollars", () => {
    const rows = [1200, 3400, 560];
    expect(partILine2(rows)).toBe(rows.reduce((total, each) => total + each, 0));
  });

  it("line 2 of no donations is 0", () => {
    expect(partILine2([])).toBe(0);
  });
});

describe("FTB 3814 Part II", () => {
  it("line 2 is 15% of line 1 (ca-3814-face-2025::sec::face-part-ii::b01)", () => {
    expect(CREDIT_RATE).toBe(0.15);
    expect(line2(24986)).toBe(3748);
    expect(line2(100)).toBe(15);
  });

  it("line 2 rounds half a dollar up", () => {
    expect(line2(28590)).toBe(4289); // 4,288.50
    expect(line2(10)).toBe(2); // 1.50
  });

  it("line 2 is never more than 15% of line 1 plus half a dollar", () => {
    for (const line1 of [0, 1, 3, 7, 99, 12345, 999999]) {
      expect(line2(line1)).toBeLessThanOrEqual(line1 * CREDIT_RATE + 0.5);
    }
  });

  it("line 3 adds the K-1 credits with their cents and rounds once (::line-3::b01)", () => {
    expect(line3([612.35])).toBe(612);
    expect(line3([100.3, 100.3])).toBe(201);
    expect(line3([])).toBe(0);
  });

  it("line 4 is the stated carryover in whole dollars, never below 0", () => {
    expect(line4(1450)).toBe(1450);
    expect(line4(-10)).toBe(0);
  });

  it("line 5 adds lines 2, 3 and 4", () => {
    expect(line5(3748, 612, 1450)).toBe(5810);
  });

  it("line 7 is line 5 less lines 6a, 6b and 6c, never below 0 (::line-7::b01)", () => {
    expect(line7(5810, 4913, 0, 0)).toBe(897);
    expect(line7(4289, 4289, 0, 0)).toBe(0);
    expect(line7(100, 150, 0, 0)).toBe(0);
  });

  it("line 7 plus the credit used equals line 5 when the tax limits it", () => {
    const available = 5810;
    const used = 4913;
    expect(line7(available, used, 0, 0) + used).toBe(available);
  });
});

describe("FTB 3814 dates (ca-3814-inst-2025::sec::b-description::b01)", () => {
  it("the credit is open for taxable years 2017 to 2026", () => {
    expect(creditYearOpen(2016)).toBe(false);
    expect(creditYearOpen(2017)).toBe(true);
    expect(creditYearOpen(2025)).toBe(true);
    expect(creditYearOpen(2026)).toBe(true);
    expect(creditYearOpen(2027)).toBe(false);
  });

  it("a donation counts on the 2025 form only when made in 2025", () => {
    expect(donatedInTaxYear("2025-01-01")).toBe(true);
    expect(donatedInTaxYear("2025-12-31")).toBe(true);
    expect(donatedInTaxYear("2024-12-31")).toBe(false);
    expect(donatedInTaxYear("2026-01-01")).toBe(false);
  });
});
