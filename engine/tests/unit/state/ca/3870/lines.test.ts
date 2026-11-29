/*
 * FTB 3870 arithmetic. The instructions publish no example with numbers; the
 * one published fact is the refundable period of a 2025 election, "taxable
 * years 2028 through 2032" (ca-3870-inst-2025::sec::line-1::b02). The rest are
 * limit tests: a total equals its parts, line 3 is a fifth, and the edge of
 * the $5,000,000 limit.
 */

import { describe, expect, it } from "vitest";
import {
  ANNUAL_REFUNDABLE_SHARE,
  BUSINESS_CREDIT_LIMIT,
  column1c,
  limitCanBind,
  line2,
  line3,
  LINE_1_ROWS,
  refundableYears,
} from "../../../../../src/state/ca/3870/lines.js";

describe("FTB 3870 constants", () => {
  it("has a $5,000,000 limit, a 20% annual share and ten rows", () => {
    expect(BUSINESS_CREDIT_LIMIT).toBe(5_000_000);
    expect(ANNUAL_REFUNDABLE_SHARE).toBe(0.2);
    expect(LINE_1_ROWS).toBe(10);
  });
});

describe("FTB 3870 instructions, line 3: the refundable period", () => {
  it("a 2025 election is paid in taxable years 2028 through 2032", () => {
    expect(refundableYears(2025)).toEqual([2028, 2029, 2030, 2031, 2032]);
  });

  it("a 2024 election is not paid before 2027", () => {
    expect(refundableYears(2024)[0]).toBe(2027);
  });
});

describe("FTB 3870 the limit", () => {
  it("binds only above $5,000,000 of tax", () => {
    expect(limitCanBind(5_000_000)).toBe(false);
    expect(limitCanBind(5_000_001)).toBe(true);
    expect(limitCanBind(0)).toBe(false);
  });
});

describe("FTB 3870 lines 1 to 3", () => {
  it("column (c) is the credit form's amount in whole dollars", () => {
    expect(column1c(1_340_135)).toBe(1_340_135);
    expect(column1c(250_000.49)).toBe(250_000);
    expect(column1c(250_000.5)).toBe(250_001);
  });

  it("line 2 is the total of column (c), and 0 with no row", () => {
    expect(line2([1_340_135, 400_000, 250_000])).toBe(1_990_135);
    expect(line2([])).toBe(0);
  });

  it("line 3 is 20% of line 2, rounded to the nearest dollar", () => {
    expect(line3(1_340_135)).toBe(268_027);
    expect(line3(1_000_000)).toBe(200_000);
    expect(line3(7)).toBe(1);
    expect(line3(13)).toBe(3);
    expect(line3(0)).toBe(0);
  });

  it("five years of line 3 give back line 2, within rounding", () => {
    for (const total of [1, 999, 1_340_135, 2_500_003]) {
      expect(Math.abs(line3(total) * 5 - total)).toBeLessThanOrEqual(2.5);
    }
  });
});
