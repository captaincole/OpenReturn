/*
 * Source: 2025 Form 4684 Section B (lines 19–39) and its instructions
 * (irs-4684-inst-2025::sec::section-b-business-and-income-producing::b01,
 * line-28::b01, part-ii-column-a::b01–b02, line-33::b01, line-38a::b01), and
 * the published examples: Pub. 547's "Business Part / Personal Part" table
 * (irs-pub-547-2025::sec::business-part-personal-part::b01) and the instructions'
 * Ishmael example (part-ii-column-a::b01).
 */

import { describe, expect, it } from "vitest";
import type {
  BusinessCasualtyEventFactValue,
  BusinessCasualtyPropertyValue,
  CasualtyPropertyValue,
} from "../../../../src/facts/index.js";
import { line11, line12, line17, propertyLines } from "../../../../src/federal/4684/lines.js";
import { PART_II_SHEETS_GAP, sectionBTotals } from "../../../../src/federal/4684/partII.js";
import {
  HOME_GAP,
  PART_I_SHEETS_GAP,
  RECAPTURE_GAP,
  businessPartI,
  businessPropertyLines,
} from "../../../../src/federal/4684/sectionB.js";

const item = (
  overrides: Partial<BusinessCasualtyPropertyValue>,
): BusinessCasualtyPropertyValue => ({
  description: "Item",
  use: "trade_or_business",
  heldMoreThanOneYear: true,
  costBasis: 1000,
  reimbursement: 0,
  fairMarketValueBefore: 1000,
  fairMarketValueAfter: 0,
  ...overrides,
});

const event = (
  description: string,
  properties: BusinessCasualtyPropertyValue[],
): BusinessCasualtyEventFactValue => ({ description, properties });

describe("Pub. 547, Business Part / Personal Part: a flooded home with a rented-out half", () => {
  // Cost $400,000 split in half; the business half took $24,000 of depreciation.
  const business = item({
    costBasis: 176000,
    reimbursement: 20000,
    fairMarketValueBefore: 190000,
    fairMarketValueAfter: 160000,
  });

  it("figures the business part in Section B: a $10,000 deductible business loss", () => {
    expect(businessPropertyLines(business)).toEqual({
      line20: 176000,
      line21: 20000,
      line22: undefined,
      line23: 190000,
      line24: 160000,
      line25: 30000,
      line26: 30000,
      line27: 10000,
    });
    expect(businessPartI(event("Flood", [business])).line28).toBe(10000);
  });

  it("figures the personal part in Section A: $9,900 after $100, nothing after 10% of $125,000", () => {
    const personal: CasualtyPropertyValue = {
      type: "House",
      costBasis: 200000,
      reimbursement: 20000,
      fairMarketValueBefore: 190000,
      fairMarketValueAfter: 160000,
    };
    const flood = {
      description: "Flood",
      federallyDeclaredDisaster: true,
      qualifiedDisasterLoss: false,
      properties: [personal],
    };
    expect(propertyLines(personal).line9).toBe(10000);
    expect(line11([flood], 0)).toBe(100);
    expect(line12([flood], 0)).toBe(9900);
    expect(line17(125000)).toBe(12500);
  });
});

describe("Part II, the instructions' Ishmael example", () => {
  it("puts the fire and the hurricane, each its own Part I, on line 29's two rows", () => {
    const fire = businessPartI(event("Fire", [item({ heldMoreThanOneYear: false })]));
    const hurricane = businessPartI(event("Hurricane", [item({ heldMoreThanOneYear: false })]));
    const totals = sectionBTotals([fire, hurricane]);
    expect(totals?.partII?.line29.map((row) => row.description)).toEqual(["Fire", "Hurricane"]);
    expect(totals?.partII?.line34).toEqual([]);
  });
});

describe("lines 20–27 of one property", () => {
  it("takes line 20 on line 26 for property totally destroyed or stolen (decision 4684-1)", () => {
    const destroyed = item({
      costBasis: 7500,
      reimbursement: 1000,
      fairMarketValueBefore: 8000,
      fairMarketValueAfter: 0,
      totallyDestroyed: true,
    });
    expect(businessPropertyLines(destroyed)).toMatchObject({
      line25: 8000,
      line26: 7500,
      line27: 6500,
    });
  });

  it("uses the smaller of line 20 and line 25 otherwise", () => {
    const damaged = item({
      costBasis: 22000,
      reimbursement: 15000,
      fairMarketValueBefore: 24000,
      fairMarketValueAfter: 3000,
    });
    expect(businessPropertyLines(damaged)).toMatchObject({
      line25: 21000,
      line26: 21000,
      line27: 6000,
    });
  });

  it("never enters less than 0 on line 27", () => {
    const covered = item({
      costBasis: 5000,
      reimbursement: 4000,
      fairMarketValueBefore: 3000,
      fairMarketValueAfter: 0,
    });
    expect(businessPropertyLines(covered).line27).toBe(0);
  });

  it("figures line 22 from the amount received in 2025, and skips lines 23–27", () => {
    const gain = item({ costBasis: 12000, reimbursement: 84000, reimbursementReceived: 84000 });
    expect(businessPropertyLines(gain)).toMatchObject({
      line21: 84000,
      line22: 72000,
      line23: undefined,
      line27: undefined,
    });
  });

  it("waits on line 22 until the amount received is stated, and enters 0 below line 20", () => {
    expect(businessPropertyLines(item({ reimbursement: 5000 })).line22).toBeUndefined();
    expect(
      businessPropertyLines(item({ reimbursement: 5000, reimbursementReceived: 600 })).line22,
    ).toBe(0);
  });

  it("leaves line 21 blank with no reimbursement", () => {
    expect(businessPropertyLines(item({})).line21).toBeUndefined();
  });
});

describe("a Part I's gaps and waits", () => {
  it("needs additional sheets for a fifth property", () => {
    expect(businessPartI(event("Fire", Array(5).fill(item({})))).gap).toBe(PART_I_SHEETS_GAP);
  });

  it("does not figure line 27 of a home used for business or rented out", () => {
    expect(businessPartI(event("Fire", [item({ homeUsedForBusinessOrRented: true })])).gap).toBe(
      HOME_GAP,
    );
  });

  it("does not figure a long-term gain that Form 4797 Part III recaptures", () => {
    const gain = item({
      reimbursement: 5000,
      reimbursementReceived: 5000,
      subjectToRecapture: true,
    });
    expect(businessPartI(event("Fire", [gain])).gap).toBe(RECAPTURE_GAP);
  });

  it("waits for the recapture answer of a long-term gain, but not of a short-term one", () => {
    const gain = { reimbursement: 5000, reimbursementReceived: 5000 };
    expect(businessPartI(event("Fire", [item(gain)])).waits).toBe(true);
    expect(
      businessPartI(event("Fire", [item({ ...gain, heldMoreThanOneYear: false })])).waits,
    ).toBe(false);
  });

  it("names a fraud loss's conductor after Property A on line 19 (QUESTIONS.md)", () => {
    const fraud = {
      ...event("Theft", [item({ description: "Brokerage account" })]),
      fraudulentArrangement: { name: "Acme Fund", tin: "00-0000001", address: "1 Main St" },
    };
    expect(businessPartI(fraud).descriptions[0]).toBe(
      "Brokerage account; arrangement conducted by Acme Fund, TIN 00-0000001, 1 Main St",
    );
  });

  it("needs line 29's additional sheet for a third casualty held 1 year or less", () => {
    const short = item({ heldMoreThanOneYear: false });
    const parts = ["A", "B", "C"].map((name) => businessPartI(event(name, [short])));
    expect(sectionBTotals(parts)).toMatchObject({ gap: PART_II_SHEETS_GAP, partII: undefined });
  });
});
