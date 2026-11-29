/*
 * Form 8883 arithmetic (federal/8883/lines.ts): the published examples of the
 * regulations that the instructions cite (sections 1.338-4 to 1.338-7), then
 * the limits the rules set with no numbers.
 */

import { describe, expect, it } from "vitest";
import {
  adjustedGrossedUpBasis,
  aggregateDeemedSalesPrice,
  partIVLines,
  partVILines,
  partVLines,
} from "../../../../src/federal/8883/lines.js";
import { roundDollars } from "../../../../src/money.js";

describe("Form 8883 line 5d, published examples", () => {
  it("26 CFR 1.338-4(c)(2) example: the grossed-up amount realized is $1,900", () => {
    // $1,000 for 50% of T by value; $100 of selling costs.
    const adsp = aggregateDeemedSalesPrice({
      stockPrice: 1000,
      costs: 100,
      liabilities: 0,
      recentlyPurchasedPercent: 50,
    });
    expect(adsp).toBe(1900);
  });

  it("26 CFR 1.338-4(g) Example 1(iv): 80 shares for $60,000 gross up to $75,000; ADSP $87,672.72", () => {
    // T's liabilities are only the deemed sale tax, $12,672.72 (1.338-5(g) Example 1(iii)).
    const inputs = {
      stockPrice: 60000,
      costs: 0,
      liabilities: 12672.72,
      recentlyPurchasedPercent: 80,
    };
    const adsp = aggregateDeemedSalesPrice(inputs);
    expect(adsp).toBeCloseTo(87672.72, 6);
    expect(partIVLines(inputs, adsp)).toEqual({
      line5a: 60000,
      line5b: 0,
      line5c: 12673,
      line5d: 87673,
    });
  });

  it("26 CFR 1.338-5(g) Example 1(iv) and (v): AGUB $85,172.72 without, $87,672.72 with a gain recognition election", () => {
    const base = {
      stockPrice: 60000,
      costs: 0,
      liabilities: 12672.72,
      recentlyPurchasedPercent: 80,
      nonrecentlyPurchasedPercent: 10,
    };
    expect(adjustedGrossedUpBasis({ ...base, nonrecentlyPurchasedBasis: 5000 })).toBeCloseTo(
      85172.72,
      6,
    );
    // With the election the 10 shares take the basis amount $7,500 (Example 1(vii)).
    expect(adjustedGrossedUpBasis({ ...base, nonrecentlyPurchasedBasis: 7500 })).toBeCloseTo(
      87672.72,
      6,
    );
  });

  it("26 CFR 1.338-6(d) Example 1: AGUB of T is $3,000; of T1, $620", () => {
    const target = { stockPrice: 2000, costs: 0, liabilities: 1000, recentlyPurchasedPercent: 100 };
    expect(
      adjustedGrossedUpBasis({
        ...target,
        nonrecentlyPurchasedPercent: 0,
        nonrecentlyPurchasedBasis: 0,
      }),
    ).toBe(3000);
    // T1: the $450 allocated to T's 90% of T1 grosses up to $500 (Example 1(viii)).
    const t1 = { stockPrice: 450, costs: 0, liabilities: 120, recentlyPurchasedPercent: 90 };
    expect(
      adjustedGrossedUpBasis({
        ...t1,
        nonrecentlyPurchasedPercent: 0,
        nonrecentlyPurchasedBasis: 0,
      }),
    ).toBe(620);
  });

  it("26 CFR 1.338-6(d) Example 2(iii): 80% for $1,600 with 20% held five years at $100 basis; AGUB $2,700", () => {
    const agub = adjustedGrossedUpBasis({
      stockPrice: 1600,
      costs: 0,
      liabilities: 1000,
      recentlyPurchasedPercent: 80,
      nonrecentlyPurchasedPercent: 20,
      nonrecentlyPurchasedBasis: 100,
    });
    expect(agub).toBe(2700);
  });
});

describe("Form 8883 Part V, published examples", () => {
  it("26 CFR 1.338-4(g) Example 1(iii) and (v): ADSP below the Class V value; goodwill appraised at $10,000 takes 0", () => {
    const lines = partVLines(87672.72, { V: 100000, VII: 10000 })!;
    expect(lines.allocation).toEqual({ I: 0, II: 0, III: 0, IV: 0, V: 87673, VI_VII: 0 });
    expect(lines.fairMarketValue.VI_VII).toBe(10000);
    expect(lines.totalAllocation).toBe(87673);
  });

  it("26 CFR 1.338-4(g) Example 3: ADSP $278,818.18; Class V at its $250,000 value, goodwill $8,818.18", () => {
    // Liabilities $50,000 plus the deemed sale tax: .34 × ($6,000 + $220,000 + $5,818.18).
    const adsp = aggregateDeemedSalesPrice({
      stockPrice: 150000,
      costs: 0,
      liabilities: 50000 + 78818.18,
      recentlyPurchasedPercent: 100,
    });
    expect(adsp).toBeCloseTo(278818.18, 6);
    const lines = partVLines(adsp, { I: 10000, II: 10000, V: 250000 })!;
    expect(lines.allocation).toEqual({
      I: 10000,
      II: 10000,
      III: 0,
      IV: 0,
      V: 250000,
      VI_VII: 8818,
    });
    expect(lines.classAllocation.VII).toBeCloseTo(8818.18, 6);
    expect(lines.totalAllocation).toBe(278818);
  });

  it("26 CFR 1.338-6(d) Example 1(vi), (vii), (xiv), (xv): T's goodwill $150, T1's $20", () => {
    const target = partVLines(3000, { I: 200, II: 300, III: 600, IV: 300, V: 1450 })!;
    expect(target.allocation).toEqual({ I: 200, II: 300, III: 600, IV: 300, V: 1450, VI_VII: 150 });
    const t1 = partVLines(620, { I: 50, IV: 200, VI: 350 })!;
    expect(t1.allocation).toEqual({ I: 50, II: 0, III: 0, IV: 200, V: 0, VI_VII: 370 });
    expect(t1.classAllocation.VI).toBe(350);
    expect(t1.classAllocation.VII).toBe(20);
  });

  it("26 CFR 1.338-6(d) Example 2 under decision 8883-1: the instructions' residual method, not the scaled allocation", () => {
    // The regulations' (c)(3) allocation gives Class V $1,294 and goodwill $134 (Example 2(vi)).
    const lines = partVLines(2700, { I: 200, II: 300, III: 600, IV: 300, V: 1450 })!;
    expect(lines.allocation).toEqual({ I: 200, II: 300, III: 600, IV: 300, V: 1300, VI_VII: 0 });
  });

  it("26 CFR 1.338-7(e) Example 4(iii), (iv): AGUB $700 all to Class V; ADSP $900 fills Class V, goodwill $100", () => {
    expect(partVLines(700, { V: 800 })!.allocation.V).toBe(700);
    const adsp = partVLines(900, { V: 800 })!;
    expect([adsp.allocation.V, adsp.allocation.VI_VII]).toEqual([800, 100]);
  });
});

describe("Form 8883 Part VI, published examples", () => {
  it("26 CFR 1.338-7(e) Example 1(v): a $60 liability raises AGUB to $330; Class V +$30, goodwill +$30", () => {
    const lines = partVILines(330, { V: 270 }, { V: 300 })!;
    expect(lines.change).toEqual({ I: 0, II: 0, III: 0, IV: 0, V: 30, VI_VII: 30 });
    expect(lines.redetermined).toEqual({ I: 0, II: 0, III: 0, IV: 0, V: 300, VI_VII: 30 });
    expect([lines.totalPreviouslyReported, lines.totalRedetermined]).toEqual([270, 330]);
  });

  it("26 CFR 1.338-7(e) Example 2: a $140 refund lowers $500 to $360; goodwill −$100, Class V −$40", () => {
    const lines = partVILines(360, { V: 400, VII: 100 }, { V: 400 })!;
    expect(lines.change).toEqual({ I: 0, II: 0, III: 0, IV: 0, V: -40, VI_VII: -100 });
    expect(lines.redetermined.V).toBe(360);
    expect(lines.redetermined.VI_VII).toBe(0);
  });

  it("26 CFR 1.338-7(e) Example 4(vi): a $120 contingent payment; Class V +$100, goodwill +$20", () => {
    const lines = partVILines(820, { V: 700 }, { V: 800 })!;
    expect([lines.change.V, lines.change.VI_VII]).toEqual([100, 20]);
    expect(lines.totalRedetermined).toBe(820);
  });
});

describe("Form 8883 limits", () => {
  const values = { I: 5000, II: 7000, III: 20000, IV: 30000, V: 60000, VI: 15000 };

  it("allocates all of line 5d and never more than a class's value, except to Class VII", () => {
    for (const price of [5000, 41000.5, 137000, 400000]) {
      const lines = partVLines(price, values)!;
      for (const each of ["II", "III", "IV", "V", "VI"] as const) {
        expect(lines.classAllocation[each]).toBeLessThanOrEqual(values[each]);
      }
      expect(lines.totalAllocation).toBe(roundDollars(price));
    }
  });

  it("a price equal to the classes' value leaves Class VII at 0; one dollar more goes to it", () => {
    const total = 137000;
    expect(partVLines(total, values)!.classAllocation.VII).toBe(0);
    expect(partVLines(total + 1, values)!.classAllocation.VII).toBe(1);
  });

  it("line 5d below Class I has no allocation (the engine makes Part V a gap)", () => {
    expect(partVLines(4999, values)).toBeUndefined();
    expect(partVLines(5000, values)!.allocation.I).toBe(5000);
  });

  it("a decrease past Classes II to VII has no allocation; exactly all of them is allowed", () => {
    const reported = { I: 1000, V: 2000, VII: 500 };
    expect(partVILines(999, reported, { I: 1000, V: 2000 })).toBeUndefined();
    expect(partVILines(1000, reported, { I: 1000, V: 2000 })!.redetermined).toEqual({
      I: 1000,
      II: 0,
      III: 0,
      IV: 0,
      V: 0,
      VI_VII: 0,
    });
  });

  it("the redetermined column is the first plus the second, row by row", () => {
    const reported = { I: 3000, II: 4000, V: 10000, VI: 2500 };
    const lines = partVILines(25000, reported, { I: 3000, II: 4000, V: 12000, VI: 3000 })!;
    for (const row of ["I", "II", "III", "IV", "V", "VI_VII"] as const) {
      expect(lines.redetermined[row]).toBe(lines.previouslyReported[row] + lines.change[row]);
    }
    expect(lines.totalRedetermined).toBe(25000);
  });

  it("with no nonrecently purchased stock, AGUB is ADSP plus both costs", () => {
    const inputs = {
      stockPrice: 900000,
      costs: 20000,
      liabilities: 150000,
      recentlyPurchasedPercent: 90,
    };
    const adsp = aggregateDeemedSalesPrice(inputs);
    const agub = adjustedGrossedUpBasis({
      ...inputs,
      nonrecentlyPurchasedPercent: 0,
      nonrecentlyPurchasedBasis: 0,
    });
    expect(adsp).toBe(1130000);
    expect(agub - adsp).toBe(40000);
  });
});
