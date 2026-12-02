/*
 * Schedule D's reads of the Form 8949 sales: column (g) of each box and the
 * Part II rows of the 28% Rate Gain Worksheet (lines 1 and 2). Sources: Form
 * 8949 instructions, columns (f) and (g) (irs-8949-inst-2025::sec::part-ii::b29,
 * b31, b36); Schedule D instructions, Exclusion of Gain on QSB Stock and line 18
 * (irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b01, line-18::b02).
 */

import { describe, expect, it } from "vitest";
import type { Form8949Box, TradeFactValue } from "../../../../src/facts/index.js";
import type { BoxedTrade } from "../../../../src/federal/8949/copyPlan.js";
import {
  adjustmentsByBox,
  dateNumber,
  salesRate28,
  section1202Entry,
} from "../../../../src/federal/schedule-d/sales.js";

const sale = (
  box: Form8949Box,
  trade: Partial<TradeFactValue>,
  extra: Partial<BoxedTrade> = {},
): BoxedTrade => ({
  box,
  basis: trade.costBasis,
  trade: { tradeId: "t", description: "x", dateSold: "06/01/2025", proceeds: 0, ...trade },
  ...extra,
});

describe("column (g) of each box", () => {
  it("adds the rows' adjustments of a box, with cents kept", () => {
    const trades = [
      sale("partI.boxA", { proceeds: 8000, costBasis: 10000, adjustmentAmount: 1200.4 }),
      sale("partI.boxA", { proceeds: 1000, costBasis: 900, adjustmentAmount: 0.4 }),
      sale("partII.boxD", { proceeds: 500, costBasis: 100 }),
    ];
    const totals = adjustmentsByBox(trades);
    expect(Object.keys(totals)).toEqual(["partI.boxA"]);
    expect(totals["partI.boxA"]).toBeCloseTo(1200.8, 6);
  });

  it("has no entry for a box whose rows hold no adjustment", () => {
    expect(adjustmentsByBox([sale("partII.boxD", { proceeds: 500, adjustmentAmount: 0 })])).toEqual(
      {},
    );
  });

  it("nets a row with more than one code (part-ii::b29: $5,000 − $1,000 = $4,000)", () => {
    const trades = [sale("partII.boxF", { adjustmentCode: "BO", adjustmentAmount: 4000 })];
    expect(adjustmentsByBox(trades)).toEqual({ "partII.boxF": 4000 });
  });

  // irs-8949-inst-2025::sec::part-ii::b29, b30: the main home example.
  it("takes the example's ($220,000) for a home sale with codes E and H", () => {
    const home = sale("partII.boxF", {
      proceeds: 320000,
      costBasis: 100000,
      adjustmentCode: "EH",
      adjustmentAmount: -220000,
    });
    expect(adjustmentsByBox([home])).toEqual({ "partII.boxF": -220000 });
  });
});

describe("the dates of a section 1202 exclusion", () => {
  it.each([
    ["MM/DD/YYYY", "03/15/2010", 20100315],
    ["MM/DD/YY", "03/15/10", 20100315],
    ["VARIOUS", "VARIOUS", undefined],
    ["blank", undefined, undefined],
  ] as Array<[string, string | undefined, number | undefined]>)("%s", (_, text, expected) => {
    expect(dateNumber(text)).toBe(expected);
  });

  it.each([
    // label, date acquired, exclusion, line 2 entry or gap
    ["after September 27, 2010: 100%, no entry", "09/28/2010", 24000, 0],
    ["after February 17, 2009 and before September 28, 2010: 75%, 1/3", "09/27/2010", 24000, 8000],
    ["the first day of the 75% period", "02/18/2009", 9000, 3000],
  ] as Array<[string, string, number, number]>)("%s", (_, date, exclusion, entry) => {
    expect(section1202Entry(exclusion, date)).toEqual({ entry });
  });

  it("is a gap on or before February 17, 2009: 50%, or 60% for empowerment zone stock", () => {
    expect(section1202Entry(10000, "02/17/2009")).toHaveProperty("gap");
  });

  it("is a gap with no date acquired", () => {
    expect(section1202Entry(10000, "VARIOUS")).toHaveProperty("gap");
  });
});

describe("28% Rate Gain Worksheet lines 1 and 2 from Form 8949 Part II", () => {
  const gold = sale("partII.boxD", { proceeds: 30000, costBasis: 18000, adjustmentCode: "C" });
  const painting = sale("partII.boxF", {
    proceeds: 25000,
    costBasis: 15000,
    adjustmentCode: "CE",
    adjustmentAmount: -2000,
  });

  it("adds each collectible row's column (h): code C (part-ii::b31)", () => {
    expect(salesRate28([gold, painting])).toEqual({
      present: true,
      collectibles: 20000,
      section1202: 0,
    });
  });

  it("leaves out a short-term collectible: line 1 reads Part II only", () => {
    const shortTerm = sale("partI.boxC", { proceeds: 9000, costBasis: 8600, adjustmentCode: "C" });
    expect(salesRate28([shortTerm])).toEqual({ present: false, collectibles: 0, section1202: 0 });
  });

  it("counts a collectibles loss on line 1", () => {
    const coins = sale("partII.boxE", { proceeds: 2000, costBasis: 3500, adjustmentCode: "C" });
    expect(salesRate28([coins]).collectibles).toBe(-1500);
  });

  it("takes 1/3 of a 75% exclusion on line 2 (code Q, part-ii::b36)", () => {
    const qsb = sale("partII.boxE", {
      proceeds: 40000,
      costBasis: 8000,
      adjustmentCode: "Q",
      adjustmentAmount: -24000,
      dateAcquired: "03/15/2010",
    });
    expect(salesRate28([qsb])).toEqual({ present: true, collectibles: 0, section1202: 8000 });
  });

  it("is a gap for a code Q row with another code: column (g) is a net amount", () => {
    const qsb = sale("partII.boxE", {
      adjustmentCode: "EQ",
      adjustmentAmount: -24500,
      dateAcquired: "03/15/2010",
    });
    expect(salesRate28([qsb]).gap).toBeDefined();
  });

  it("waits for a row in a foreign currency with no rate yet", () => {
    expect(salesRate28([{ ...gold, waitsForRate: true }])).toMatchObject({ waits: true });
  });

  it("has nothing with no code C or Q row", () => {
    const plain = sale("partII.boxD", { proceeds: 500, costBasis: 100, adjustmentCode: "W" });
    expect(salesRate28([plain])).toEqual({ present: false, collectibles: 0, section1202: 0 });
  });
});
