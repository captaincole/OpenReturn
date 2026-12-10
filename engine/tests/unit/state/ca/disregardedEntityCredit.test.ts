/*
 * The shared limit on a California credit through a disregarded single member
 * LLC (state/ca/disregardedEntityCredit.ts; ca-rtc-2025::sec::s17039::g-2):
 * the answer as the forms read it, and the cap on the credit applied.
 */

import { describe, expect, it } from "vitest";
import {
  creditCapThroughLlc,
  LLC_TAX_KEY,
  llcTaxesOf,
  llcTaxMissing,
  usedWithinCap,
} from "../../../../src/state/ca/disregardedEntityCredit.js";

describe("the stated tax on each LLC's income", () => {
  it("reads one whole-dollar amount for each LLC", () => {
    expect(llcTaxesOf([{ entityName: "A LLC", taxOnIncome: 1234.5 }])).toEqual([1235]);
    expect(
      llcTaxesOf([
        { entityName: "A LLC", taxOnIncome: 0 },
        { entityName: "B LLC", taxOnIncome: 10 },
      ]),
    ).toEqual([0, 10]);
  });

  it("is not stated when missing, empty, or with an amount below 0", () => {
    expect(llcTaxesOf(undefined)).toBeUndefined();
    expect(llcTaxesOf([])).toBeUndefined();
    expect(llcTaxesOf([{ entityName: "A LLC", taxOnIncome: -1 }])).toBeUndefined();
    expect(llcTaxesOf(500)).toBeUndefined();
  });

  it("is asked only when a credit came through an LLC and it is not stated", () => {
    expect(llcTaxMissing(true, undefined)).toEqual([LLC_TAX_KEY]);
    expect(llcTaxMissing(true, [0])).toEqual([]);
    expect(llcTaxMissing(false, undefined)).toEqual([]);
  });
});

describe("the cap on a credit applied", () => {
  it("holds back the LLC's part the tax on its income cannot take", () => {
    // $10,000 available, $6,000 of it from the LLC, $2,500 of tax on the LLC's income.
    expect(creditCapThroughLlc(10_000, 6_000, [2_500])).toBe(6_500);
  });

  it("holds back nothing when the tax on the LLC's income covers its part", () => {
    expect(creditCapThroughLlc(10_000, 6_000, [9_000])).toBe(10_000);
  });

  it("holds back the whole LLC part for a loss (0)", () => {
    expect(creditCapThroughLlc(10_000, 10_000, [0])).toBe(0);
  });

  it("is the credit with no LLC part, waits without the answer, and is a gap with two LLCs", () => {
    expect(creditCapThroughLlc(10_000, 0, undefined)).toBe(10_000);
    expect(creditCapThroughLlc(10_000, 6_000, undefined)).toBeUndefined();
    expect(creditCapThroughLlc(10_000, 6_000, [1, 2])).toMatchObject({ unsupported: true });
  });

  it("caps a credit used, and leaves it with no cap", () => {
    expect(usedWithinCap(8_000, 6_500)).toBe(6_500);
    expect(usedWithinCap(8_000, undefined)).toBe(8_000);
  });
});
