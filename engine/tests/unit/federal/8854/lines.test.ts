/*
 * Form 8854 arithmetic (federal/8854/lines.ts): the Xavier example of the 2025
 * instructions, the covered-expatriate tests at their edges, the balance sheet
 * totals, the basis of column (c) and the column (g) shares.
 */

import { describe, expect, it } from "vitest";
import type {
  ExpatriationBalanceSheetValue,
  ExpatriationTestsValue,
} from "../../../../src/facts/index.js";
import {
  AVERAGE_TAX_THRESHOLD_2025,
  averageTaxIsOverThreshold,
  balanceSheetLines,
  columnCBasis,
  deemedSaleRows,
  deemedSaleTotals,
  deferredTaxShares,
  EXCLUSION_AMOUNT_2025,
  isCoveredExpatriate,
  NET_WORTH_THRESHOLD,
  taxEligibleForDeferral,
} from "../../../../src/federal/8854/lines.js";
import { sum } from "../../../../src/money.js";

const tests = (changes: Partial<ExpatriationTestsValue> = {}): ExpatriationTestsValue => ({
  taxLiabilities: [100000, 100000, 100000, 100000, 100000],
  significantAssetChanges: false,
  dualCitizenAtBirth: false,
  minorWithTenYearsOrLess: false,
  certifiesCompliance: true,
  ...changes,
});

describe("Xavier (irs-8854-inst-2025::sec::line-2-3::b04, ::basis-fmv-built-in-gain-loss::b01)", () => {
  const rows = deemedSaleRows([
    { fmv: 2000000, basis: 200000 },
    { fmv: 1000000, basis: 800000 },
    { fmv: 500000, basis: 800000 },
  ]);

  it("figures each built-in gain or loss in column (d)", () => {
    expect(rows.map((row) => row.columnD)).toEqual([1800000, 200000, -300000]);
  });

  it("allocates $801,000 and $89,000 of the exclusion: column (e) is 999,000 and 111,000", () => {
    expect(rows.map((row) => row.columnE)).toEqual([999000, 111000, undefined]);
  });

  it("totals line 3: column (d) 1,700,000 and column (e) 1,110,000", () => {
    expect(deemedSaleTotals(rows)).toEqual({ columnD: 1700000, columnE: 1110000 });
  });
});

describe("the exclusion (line-2-3::b03, b04)", () => {
  it("is $890,000 for 2025", () => {
    expect(EXCLUSION_AMOUNT_2025).toBe(890000);
  });

  it("with a total gain under $890,000, uses the total gain: every column (e) is 0", () => {
    const rows = deemedSaleRows([
      { fmv: 500000, basis: 100000 },
      { fmv: 300000, basis: 200000 },
    ]);
    expect(rows.map((row) => row.columnE)).toEqual([0, 0]);
  });

  it("with a total gain of exactly $890,000, leaves no gain", () => {
    const rows = deemedSaleRows([{ fmv: 990000, basis: 100000 }]);
    expect(rows[0].columnE).toBe(0);
  });

  it("one dollar over the exclusion leaves $1", () => {
    const rows = deemedSaleRows([{ fmv: 990001, basis: 100000 }]);
    expect(rows[0].columnE).toBe(1);
  });

  it("allocates whole dollars that add to the exclusion, so column (e) adds to the gain less $890,000", () => {
    const rows = deemedSaleRows([
      { fmv: 1450000, basis: 310000 },
      { fmv: 720000, basis: 402000 },
      { fmv: 40000, basis: 8000 },
    ]);
    const totals = deemedSaleTotals(rows);
    expect(totals.columnE).toBe(totals.columnD - EXCLUSION_AMOUNT_2025);
    for (const row of rows) expect(row.columnE).toBeLessThanOrEqual(row.columnD);
  });

  it("keeps a loss whole when losses bring the net below the exclusion (decision 8854-1)", () => {
    const rows = deemedSaleRows([
      { fmv: 1100000, basis: 100000 },
      { fmv: 100000, basis: 600000 },
    ]);
    expect(rows.map((row) => [row.columnD, row.columnE])).toEqual([
      [1000000, 110000],
      [-500000, undefined],
    ]);
  });

  it("gives a property with no gain or loss no column (e)", () => {
    expect(deemedSaleRows([{ fmv: 185000, basis: 185000 }])[0]).toEqual({
      columnB: 185000,
      columnC: 185000,
      columnD: 0,
    });
  });
});

describe("column (c) basis (line-2-3::b02)", () => {
  it("is not less than the FMV on the date the person first became a resident", () => {
    expect(columnCBasis({ fmv: 515000, basis: 260000, fmvWhenFirstResident: 300000 })).toBe(300000);
  });

  it("keeps a basis above that FMV", () => {
    expect(columnCBasis({ fmv: 515000, basis: 320000, fmvWhenFirstResident: 300000 })).toBe(320000);
  });

  it("is the basis with the section 877A(h)(2) election", () => {
    expect(
      columnCBasis({
        fmv: 40000,
        basis: 8000,
        fmvWhenFirstResident: 20000,
        electsSection877AH2: true,
      }),
    ).toBe(8000);
  });

  // 8854-F10: IRC § 877A(h)(2) applies only to alien first-residency dates, not U.S. citizens by birth.
  it("ignores fmvWhenFirstResident for a U.S. citizen by birth", () => {
    expect(columnCBasis({ fmv: 1500000, basis: 100000, fmvWhenFirstResident: 400000 }, true)).toBe(
      100000,
    );
    const rows = deemedSaleRows(
      [{ fmv: 1500000, basis: 100000, fmvWhenFirstResident: 400000 }],
      EXCLUSION_AMOUNT_2025,
      true,
    );
    expect(rows).toEqual([
      { columnB: 1500000, columnC: 100000, columnD: 1400000, columnE: 510000 },
    ]);
  });
});

describe("who is a covered expatriate (who-must-file::b05 to b07)", () => {
  it("prints $206,000 and $2 million", () => {
    expect([AVERAGE_TAX_THRESHOLD_2025, NET_WORTH_THRESHOLD]).toEqual([206000, 2000000]);
  });

  it("is not covered at an average of exactly $206,000 ('more than')", () => {
    const at = [206000, 206000, 206000, 206000, 206000];
    expect(averageTaxIsOverThreshold(at)).toBe(false);
    expect(averageTaxIsOverThreshold([206000, 206000, 206000, 206000, 206005])).toBe(true);
    expect(
      isCoveredExpatriate(
        tests({ taxLiabilities: [206000, 206000, 206000, 206000, 206000] }),
        at,
        0,
      ),
    ).toBe(false);
  });

  it("is covered at a net worth of exactly $2 million ('or more'), not $1 less", () => {
    const liabilities = [0, 0, 0, 0, 0];
    expect(isCoveredExpatriate(tests(), liabilities, 2000000)).toBe(true);
    expect(isCoveredExpatriate(tests(), liabilities, 1999999)).toBe(false);
  });

  it("is covered without the certification, whatever the tests", () => {
    expect(isCoveredExpatriate(tests({ certifiesCompliance: false }), [0, 0, 0, 0, 0], 0)).toBe(
      true,
    );
    expect(
      isCoveredExpatriate(
        tests({ certifiesCompliance: false, minorWithTenYearsOrLess: true }),
        [0, 0, 0, 0, 0],
        0,
      ),
    ).toBe(true);
  });

  it("excepts a dual citizen with Yes on lines 4 and 5 from the first two tests", () => {
    const dual = tests({ dualCitizenAtBirth: true, residentNotMoreThan10Of15Years: true });
    expect(isCoveredExpatriate(dual, [300000, 300000, 300000, 300000, 300000], 5000000)).toBe(
      false,
    );
    const longResident = tests({ dualCitizenAtBirth: true, residentNotMoreThan10Of15Years: false });
    expect(isCoveredExpatriate(longResident, [0, 0, 0, 0, 0], 5000000)).toBe(true);
  });

  it("excepts a minor with Yes on line 6 from the first two tests", () => {
    expect(
      isCoveredExpatriate(tests({ minorWithTenYearsOrLess: true }), [0, 0, 0, 0, 0], 5000000),
    ).toBe(false);
  });

  // 8854-F1: omitting line 5 when line 4 is Yes leaves covered status undetermined if above thresholds.
  it("returns undefined when line 4 is Yes, line 5 is omitted, and a threshold is met", () => {
    const omitted = tests({ dualCitizenAtBirth: true, residentNotMoreThan10Of15Years: undefined });
    expect(isCoveredExpatriate(omitted, [0, 0, 0, 0, 0], 3000000)).toBeUndefined();
    expect(
      isCoveredExpatriate(omitted, [300000, 300000, 300000, 300000, 300000], 0),
    ).toBeUndefined();
    expect(isCoveredExpatriate(omitted, [0, 0, 0, 0, 0], 1000000)).toBe(false);
    expect(
      isCoveredExpatriate({ ...omitted, minorWithTenYearsOrLess: true }, [0, 0, 0, 0, 0], 3000000),
    ).toBe(false);
    expect(
      isCoveredExpatriate({ ...omitted, certifiesCompliance: false }, [0, 0, 0, 0, 0], 3000000),
    ).toBe(true);
  });
});

describe("the balance sheet (line-20::b01, line-5a::b01)", () => {
  const sheet: ExpatriationBalanceSheetValue = {
    assets: {
      cash: { fmv: 1000.4, basis: 1000.4 },
      foreignNonmarketableStock: { fmv: 5000, basis: 2000 },
      trustBeneficialInterests: { fmv: 3000, basis: 999 },
    },
    controlledForeignStock: { fmv: 4000, basis: 1500 },
    mortgages: 2500,
    otherLiabilities: 600,
  };
  const lines = balanceSheetLines(sheet);

  it("adds lines 1 to 19 without line 5a, and line 10 has no column (b)", () => {
    expect([lines.line20Fmv, lines.line20Basis]).toEqual([9000, 3000]);
    expect(lines.assets.trustBeneficialInterests).toEqual({ fmv: 3000 });
    expect(lines.line5a).toEqual({ fmv: 4000, basis: 1500 });
  });

  it("totals the liabilities on line 24, and line 25 is line 20 column (a) less line 24", () => {
    expect([lines.line21, lines.line22, lines.line23, lines.line24, lines.line25]).toEqual([
      undefined,
      2500,
      600,
      3100,
      5900,
    ]);
  });

  it("can print a negative net worth", () => {
    expect(balanceSheetLines({ assets: { cash: { fmv: 10 } }, mortgages: 50 }).line25).toBe(-40);
  });
});

describe("the tax deferred (asset-a-1-800-000-801-000-999-000::b01, b02)", () => {
  it("line 4 is line 2 less line 3", () => {
    expect(taxEligibleForDeferral(900000, 325000)).toBe(575000);
  });

  it("shares $575,000 by column (e), the shares add to line 4, and a row with no gain gets 0", () => {
    const shares = deferredTaxShares(575000, [500000, 300000, undefined, 200000]);
    expect(shares).toEqual([287500, 172500, 0, 115000]);
    expect(sum(...shares)).toBe(575000);
  });
});
