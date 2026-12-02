/*
 * Schedule SE's pure arithmetic: church employee income (line 5b) and the
 * optional methods of Part II (lines 15 to 17), with every numeric example of
 * Pub. 334 (nonfarm) and Pub. 225 (farm), and the limits of the form.
 */

import { describe, expect, it } from "vitest";
import {
  churchNetEarnings,
  farmOptionalLine15,
  farmOptionalMethodAllowed,
  netEarnings,
  nonfarmOptionalLine16,
  nonfarmOptionalLine17,
  nonfarmOptionalMethodAllowed,
  OPTIONAL_METHOD_MAXIMUM,
  type NonfarmOptionalTest,
} from "../../../../src/federal/schedule-se/lines.js";
import {
  optionalMethods,
  optionalNetEarnings,
  type FarmAmounts,
  type NonfarmAmounts,
} from "../../../../src/federal/schedule-se/optionalMethods.js";

/* The nonfarm method's tests with line 17 figured as the form does, line 15 blank. */
function nonfarm(gross: number, net: number, extra: Partial<NonfarmOptionalTest> = {}) {
  const line17 = nonfarmOptionalLine17(gross, nonfarmOptionalLine16(undefined));
  const test: NonfarmOptionalTest = {
    netNonfarmProfits: net,
    grossNonfarmIncome: gross,
    regularlySelfEmployed: true,
    priorYearsUsed: 0,
    line17,
    ...extra,
  };
  return { allowed: nonfarmOptionalMethodAllowed(test), line17, actual: netEarnings(net) };
}

describe("Pub. 334 Table 10-1, gross nonfarm income of $10,860 or less", () => {
  it("Example 1: $5,400 gross, $1,200 net: actual $1,108, optional $3,600", () => {
    expect(nonfarm(5400, 1200)).toEqual({ allowed: true, line17: 3600, actual: 1108 });
  });
  it("Example 2: $1,200 gross, $900 net: not less than 72.189%, the regular method", () => {
    expect(nonfarm(1200, 900).allowed).toBe(false);
  });
  it("Example 3: a $700 net loss: the method reports $3,600", () => {
    expect(nonfarm(5400, -700)).toMatchObject({ allowed: true, line17: 3600 });
  });
  it("Example 4: $525 gross, $175 net: both methods under $400, no SE tax", () => {
    const result = nonfarm(525, 175);
    expect(result.line17).toBe(350);
    expect(result.actual).toBe(162);
    expect(result.line17).toBeLessThan(400);
  });
});

describe("Pub. 334 Table 10-1, gross nonfarm income of more than $10,860", () => {
  it("Example 1: $12,000 gross, $1,200 net: optional $7,240", () => {
    expect(nonfarm(12000, 1200)).toEqual({ allowed: true, line17: 7240, actual: 1108 });
  });
  it("Example 2: $8,900 net is not less than $7,840: the regular method", () => {
    expect(nonfarm(12000, 8900).allowed).toBe(false);
  });
  it("Example 3: a $700 net loss: the method reports $7,240", () => {
    expect(nonfarm(12000, -700)).toMatchObject({ allowed: true, line17: 7240 });
  });
  it("schedule-se-1: the table's $7,840 is not used; line 17 stops at line 16, $7,240", () => {
    expect(nonfarmOptionalLine17(20000, nonfarmOptionalLine16(undefined))).toBe(7240);
  });
});

describe("Pub. 225 farm optional method", () => {
  it("Example: $540 gross, $460 net: optional $360, actual $425", () => {
    expect(farmOptionalMethodAllowed(540, 460)).toBe(true);
    expect(farmOptionalLine15(540)).toBe(360);
    expect(netEarnings(460)).toBe(425);
  });
  it("Table 12-1: gross over $10,860 gives $7,240", () => {
    expect(farmOptionalLine15(10860)).toBe(7240);
    expect(farmOptionalLine15(25000)).toBe(7240);
  });
  it("test (a) gross $10,860 or less, or (b) net under $7,840", () => {
    expect(farmOptionalMethodAllowed(10860, 9000)).toBe(true);
    expect(farmOptionalMethodAllowed(10861, 7839)).toBe(true);
    expect(farmOptionalMethodAllowed(10861, 7840)).toBe(false);
  });
  it("gross farm income below zero counts as zero", () => {
    expect(farmOptionalLine15(-300)).toBe(0);
  });
});

describe("nonfarm optional method limits", () => {
  it("net profit must be under $7,840 and under 72.189% of gross", () => {
    expect(nonfarm(20000, 7839).allowed).toBe(true);
    expect(nonfarm(20000, 7840).allowed).toBe(false);
    expect(nonfarm(10000, 7218).allowed).toBe(true);
    expect(nonfarm(10000, 7219).allowed).toBe(false);
  });
  it("regularly self-employed, and fewer than 5 earlier years", () => {
    expect(nonfarm(5400, 1200, { regularlySelfEmployed: false }).allowed).toBe(false);
    expect(nonfarm(5400, 1200, { priorYearsUsed: 4 }).allowed).toBe(true);
    expect(nonfarm(5400, 1200, { priorYearsUsed: 5 }).allowed).toBe(false);
  });
  it("line 17 may not be less than the actual nonfarm net earnings", () => {
    const line16 = nonfarmOptionalLine16(7240);
    expect(line16).toBe(0);
    const test = {
      netNonfarmProfits: 1200,
      grossNonfarmIncome: 5400,
      regularlySelfEmployed: true,
      priorYearsUsed: 0,
      line17: nonfarmOptionalLine17(5400, line16),
    };
    expect(nonfarmOptionalMethodAllowed(test)).toBe(false);
    expect(nonfarmOptionalMethodAllowed({ ...test, netNonfarmProfits: -500 })).toBe(true);
  });
});

describe("both optional methods (Pub. 334, using both)", () => {
  const farm: FarmAmounts = {
    any: true,
    grossIncome: 4500,
    profit: -800,
    crp: undefined,
    gap: undefined,
  };
  const business: NonfarmAmounts = {
    any: true,
    grossIncome: 9000,
    profit: 2400,
    grossIncomeGap: undefined,
  };
  const answers = {
    farmOptionalMethod: true,
    nonfarmOptionalMethod: true,
    regularlySelfEmployed: true,
    nonfarmOptionalPriorYears: 1,
  };
  it("line 16 is $7,240 less line 15, and line 4b never passes $7,240", () => {
    const methods = optionalMethods(answers, farm, business);
    expect(methods.farm).toEqual({ kind: "applied", line15: 3000 });
    expect(methods.nonfarm).toEqual({ kind: "applied", line16: 4240, line17: 4240 });
    expect(optionalNetEarnings(methods)).toBe(OPTIONAL_METHOD_MAXIMUM);
  });
  it("a failed test leaves that part to the regular method", () => {
    const methods = optionalMethods(answers, farm, { ...business, profit: 8000 });
    expect(methods.nonfarm).toEqual({ kind: "not_used" });
    expect(optionalNetEarnings(methods)).toBe(3000);
  });
  it("waits for the earlier-year answers; a business that sells goods is a gap", () => {
    const waiting = optionalMethods({ nonfarmOptionalMethod: true }, farm, business);
    expect(waiting.nonfarm).toEqual({ kind: "waits" });
    expect(optionalNetEarnings(waiting)).toBeUndefined();
    const goods = optionalMethods(answers, farm, { ...business, grossIncomeGap: "no line 4" });
    expect(goods.nonfarm).toEqual({ kind: "gap", reason: "no line 4" });
  });
  it("not elected: no Part II", () => {
    const methods = optionalMethods({}, farm, business);
    expect(methods).toEqual({ farm: { kind: "not_used" }, nonfarm: { kind: "not_used" } });
    expect(optionalNetEarnings(methods)).toBeUndefined();
  });
});

describe("line 5b, church employee income", () => {
  it("92.35% of line 5a, to the dollar", () => {
    expect(churchNetEarnings(8400)).toBe(7757);
  });
  it("under $100 is -0-; the $108.28 threshold rounds to $100", () => {
    expect(churchNetEarnings(108)).toBe(100);
    expect(churchNetEarnings(107)).toBe(0);
  });
});
