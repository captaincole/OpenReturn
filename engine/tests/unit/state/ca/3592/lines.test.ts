/*
 * FTB 3592's arithmetic (lines.ts). The form and its instructions publish no
 * example with numbers (QUESTIONS.md), so these are limit tests: totals equal
 * their parts, the credit used never passes the credit or the tax, the
 * carryover is never negative, and each threshold edge.
 */

import { describe, expect, it } from "vitest";
import {
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  BUSINESS_CREDIT_LIMIT,
  caContributionLimitCanBind,
  COLLEGE_ACCESS_CREDIT_CODE,
  COLLEGE_ACCESS_CREDIT_NAME,
  creditUsedUpToTax,
  deductedContribution,
  ELECTED_REFUNDABLE_UNDER_THE_LIMIT,
  limitCanBind,
  line1a,
  line2,
  line3,
  line4,
  line5,
  line7,
} from "../../../../../src/state/ca/3592/lines.js";

describe("FTB 3592 lines 1a to 5", () => {
  it("rounds the certified credit and the carryover to whole dollars", () => {
    expect(line1a(10000.49)).toBe(10000);
    expect(line1a(10000.5)).toBe(10001);
    expect(line4(2499.5)).toBe(2500);
  });

  it("keeps the cents of the K-1 credits while adding and rounds the total once", () => {
    expect(line2([700.4, 800.4])).toBe(1501);
    expect(line2([])).toBe(0);
  });

  it("adds line 1a and line 2, and a skipped line 1a adds nothing", () => {
    expect(line3(10000, 1500)).toBe(11500);
    expect(line3(undefined, 6400)).toBe(6400);
  });

  it("adds line 3 and line 4", () => {
    expect(line5(11500, 2500)).toBe(14000);
  });
});

describe("FTB 3592 line 6a without Schedule P (540)", () => {
  it("takes the whole credit when the tax covers it", () => {
    expect(creditUsedUpToTax(14000, 20135)).toBe(14000);
  });

  it("stops at the tax, and takes nothing from no tax", () => {
    expect(creditUsedUpToTax(6400, 4591)).toBe(4591);
    expect(creditUsedUpToTax(6400, 0)).toBe(0);
    expect(creditUsedUpToTax(6400, -50)).toBe(0);
  });

  it("is never more than the credit or the tax", () => {
    for (const [credit, tax] of [
      [0, 100],
      [100, 0],
      [250, 249],
      [249, 250],
    ]) {
      const used = creditUsedUpToTax(credit, tax);
      expect(used).toBeLessThanOrEqual(credit);
      expect(used).toBeLessThanOrEqual(Math.max(tax, 0));
    }
  });
});

describe("FTB 3592 lines 6b, 6c and 7", () => {
  it("enters 0 on line 6b for an individual and on line 6c under the limit", () => {
    expect(ASSIGNED_CREDIT_OF_AN_INDIVIDUAL).toBe(0);
    expect(ELECTED_REFUNDABLE_UNDER_THE_LIMIT).toBe(0);
  });

  it("carries line 5 less lines 6a, 6b and 6c", () => {
    expect(line7(6400, 4591, 0, 0)).toBe(1809);
    expect(line7(14000, 14000, 0, 0)).toBe(0);
  });

  it("never carries a negative amount", () => {
    expect(line7(100, 150, 0, 0)).toBe(0);
  });

  it("with line 6a used in full plus line 7 equals line 5", () => {
    const available = 6400;
    const used = creditUsedUpToTax(available, 4591);
    expect(used + line7(available, used, 0, 0)).toBe(available);
  });
});

describe("the $5,000,000 business credit limitation", () => {
  it("cannot bind at or below $5,000,000 of tax", () => {
    expect(BUSINESS_CREDIT_LIMIT).toBe(5_000_000);
    expect(limitCanBind(5_000_000)).toBe(false);
    expect(limitCanBind(5_000_001)).toBe(true);
  });
});

describe("Schedule CA (540) line 11 column B", () => {
  it("subtracts the stated College Access part of the cash gifts", () => {
    expect(deductedContribution(10000, 13000)).toBe(10000);
  });

  it("never subtracts more than the federal line holds, nor less than 0", () => {
    expect(deductedContribution(20000, 13000)).toBe(13000);
    expect(deductedContribution(-5, 13000)).toBe(0);
  });

  it("sees the 50% limit bind only when the other gifts are above half of federal AGI", () => {
    expect(caContributionLimitCanBind(13000, 10000, 280000)).toBe(false);
    expect(caContributionLimitCanBind(150000, 10000, 280000)).toBe(false);
    expect(caContributionLimitCanBind(150001, 10000, 280000)).toBe(true);
  });
});

describe("the Credit Table entry", () => {
  it("is code 235, College Access Tax", () => {
    expect(COLLEGE_ACCESS_CREDIT_CODE).toBe("235");
    expect(COLLEGE_ACCESS_CREDIT_NAME).toBe("College Access Tax");
  });
});
