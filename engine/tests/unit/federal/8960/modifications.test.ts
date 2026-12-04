/*
 * Form 8960 lines 3, 5c, 7, 9c, 13 and 14, and the election boxes, as pure
 * functions of the filing info. Sources:
 * irs-8960-inst-2025::sec::line-7-other-modifications-to-investment-income-later::b01, ::b02 (line 3);
 * ::line-7-other-modifications-to-investment-income::b04, ::b09, ::b10 (line 7, code H, the NOL example);
 * ::line-13-modified-adjusted-gross-income-magi::b02 and ::line-6-adjustments-to-investment-income-for::b03 (CFCs);
 * ::election-to-file-jointly-with-nonresident::b01, ::b04 (the 6013 boxes);
 * ::part-ii-investment-expenses::b06, ::b07 (the reasonable method example).
 */

import { describe, expect, it } from "vitest";
import type { FormAccessor } from "../../../../src/defineForm.js";
import {
  cfcLine6,
  cfcMagiAdjustment,
  election1411gBox,
  jointElectionBox,
  line14Threshold,
  separateSpouseGap,
} from "../../../../src/federal/8960/elections.js";
import type { Form8960FilingInfo } from "../../../../src/federal/8960/filingInfo.js";
import { netInvestmentIncome } from "../../../../src/federal/8960/lines.js";
import {
  line13,
  line3,
  line5c,
  line7,
  line8,
  line9c,
} from "../../../../src/federal/8960/modifications.js";
import type { Form8960 } from "../../../../src/federal/8960/types.js";
import type { Receipt } from "../../../../src/federal/passThrough/receipts.js";
import { roundDollars } from "../../../../src/money.js";

const JOINT: Form8960FilingInfo = { filingStatus: "married_filing_jointly" };

const isGap = (value: unknown) => (value as { unsupported?: boolean })?.unsupported === true;

const accessor = (values: Record<string, number>) => values as unknown as FormAccessor<Form8960>;

/* A trust K-1 receipt with one box 14 code H amount for each trust. */
const codeH = (...amounts: number[]): Receipt =>
  ({
    kind: "received",
    items: amounts.map((amount, index) => ({
      entity: { key: `k1.trust.t${index}`, name: `Trust ${index}`, form: "1041" },
      item: { type: "net_investment_income", amount },
    })),
  }) as unknown as Receipt;

describe("Form 8960 line 3, annuities (1099-R code D)", () => {
  it("adds box 2a of each code D 1099-R, rounding the total once", () => {
    expect(line3({ nonqualifiedAnnuities: [9000.4, 1200.3] })).toBe(10201);
  });

  it("is blank with no code D 1099-R", () => {
    expect(line3({})).toBeUndefined();
  });

  it("is a gap when box 2b says the taxable amount is not determined", () => {
    expect(isGap(line3({ nonqualifiedAnnuities: "undetermined" }))).toBe(true);
  });
});

describe("Form 8960 lines 5c and 9c, stated answers", () => {
  it("takes the worksheet line 3(d) the taxpayer states, signed", () => {
    expect(line5c(undefined, { partnershipDispositionAdjustment: -12500.4 })).toBe(-12500);
    expect(line5c(undefined, {})).toBeUndefined();
  });

  it("takes the allowed miscellaneous investment expenses the taxpayer states", () => {
    expect(line9c(undefined, { allowedMiscInvestmentExpenses: 640 })).toBe(640);
    expect(line9c(undefined, { allowedMiscInvestmentExpenses: 0 })).toBeUndefined();
  });
});

describe("Form 8960 line 7", () => {
  it("is blank with nothing to add (no unsupported stub)", () => {
    expect(line7(undefined, {})).toBeUndefined();
  });

  it("enters box 14 code H of each trust K-1, positive or negative", () => {
    expect(line7(undefined, { passThroughNetInvestmentAdjustment: codeH(1500, -400) })).toBe(1100);
  });

  it("Example: Calculation of Section 1411 NOL for NIIT, 2025: $110,000 at 50% is ($55,000)", () => {
    // The applicable portion of the 2023 NOL is $60,000 / $120,000 = 50% (b09, b10).
    const applicable = 110000 * (60000 / 120000);
    expect(line7(undefined, { otherModifications: -applicable })).toBe(-55000);
  });

  it("the same example, 2024: the four NOL years give ($75,000)", () => {
    const portions = [150000 * 0, 100000 * 0.3, 40000 * 1, 10000 * 0.5];
    const total = portions[0]! + portions[1]! + portions[2]! + portions[3]!;
    expect(line7(undefined, { otherModifications: -total })).toBe(-75000);
  });

  it("waits while a K-1 waits, and shows its gap", () => {
    const waiting = { kind: "waiting", factKeys: ["k1.trust.t0"] } as Receipt;
    expect(line7(undefined, { passThroughNetInvestmentAdjustment: waiting })).toBeUndefined();
    const gap = { kind: "unsupported", reason: "a K-1 gap" } as Receipt;
    expect(isGap(line7(undefined, { passThroughNetInvestmentAdjustment: gap }))).toBe(true);
  });
});

describe("Form 8960 line 13, MAGI", () => {
  const agi = accessor({ "form-1040.line.11b": 309000 });

  it("is AGI with nothing to adjust", () => {
    expect(line13(agi, JOINT)).toBe(309000);
  });

  it("adds a positive code H amount", () => {
    expect(line13(agi, { ...JOINT, passThroughNetInvestmentAdjustment: codeH(1500) })).toBe(310500);
  });

  it("waits for the trust's MAGI change while a code H amount is negative, then adds it", () => {
    const info = { ...JOINT, passThroughNetInvestmentAdjustment: codeH(1500, -800) };
    expect(line13(agi, info)).toBeUndefined();
    expect(line13(agi, { ...info, trustMagiAdjustment: -300 })).toBe(310200);
  });
});

describe("Form 8960 CFC inclusions and the section 1.1411-10(g) election", () => {
  const gilti: Form8960FilingInfo = {
    ...JOINT,
    mustFile: { "form-8992": { value: true } as never },
    form8992Figures: { lines: { partII: { line5: 40000 } } } as never,
  };

  it("without the election takes the inclusion out of MAGI and leaves line 6 at 0", () => {
    expect(cfcMagiAdjustment(gilti)).toBe(-40000);
    expect(cfcLine6(gilti)).toBe(0);
    expect(line13(accessor({ "form-1040.line.11b": 300000 }), gilti)).toBe(260000);
  });

  it("with the election puts the inclusion on line 6 and keeps MAGI at AGI", () => {
    const elected = { ...gilti, cfcSection1411gElection: true };
    expect(cfcLine6(elected)).toBe(40000);
    expect(cfcMagiAdjustment(elected)).toBe(0);
    expect(election1411gBox(undefined, elected)).toBe(true);
  });

  it("with a section 962 election (Form 1118 files) the inclusion is not in AGI: MAGI takes nothing off", () => {
    const with962 = {
      ...gilti,
      mustFile: { ...gilti.mustFile, "form-1118": { value: true } as never },
    };
    expect(cfcMagiAdjustment(with962)).toBe(0);
    expect(cfcLine6(with962)).toBe(0);
    expect(isGap(cfcLine6({ ...with962, cfcSection1411gElection: true }))).toBe(true);
  });

  it("leaves the box blank with no election and checks it for a QEF's", () => {
    expect(election1411gBox(undefined, {})).toBeUndefined();
    const qef = { form8621Totals: { section1411gElection: true } as never };
    expect(election1411gBox(undefined, qef)).toBe(true);
  });
});

describe("Form 8960 section 6013(g) and (h) boxes", () => {
  const elected = (applied: boolean | undefined): Form8960FilingInfo => ({
    ...JOINT,
    nonresidentSpouseElection: "section_6013h",
    jointElectionAppliedForNiit: applied,
  });

  it("checks the box of the election the couple applies for the NIIT, at the joint threshold", () => {
    expect(jointElectionBox("section_6013h")(undefined, elected(true))).toBe(true);
    expect(jointElectionBox("section_6013g")(undefined, elected(true))).toBeUndefined();
    expect(line14Threshold(elected(true))).toBe(250000);
  });

  it("without the NIIT election: blank box, $125,000, and NII and MAGI are the U.S. spouse's gap", () => {
    const info = elected(false);
    expect(jointElectionBox("section_6013h")(undefined, info)).toBeUndefined();
    expect(line14Threshold(info)).toBe(125000);
    expect(isGap(separateSpouseGap(info))).toBe(true);
    expect(isGap(line8(accessor({ "0.line.1": 1000 }), info))).toBe(true);
    expect(isGap(line13(accessor({ "form-1040.line.11b": 300000 }), info))).toBe(true);
  });

  it("waits while the couple has not said whether they apply it", () => {
    expect(line14Threshold(elected(undefined))).toBeUndefined();
    expect(line13(accessor({ "form-1040.line.11b": 300000 }), elected(undefined))).toBeUndefined();
  });

  it("has no effect on a return that is not joint", () => {
    const separate = { ...elected(false), filingStatus: "married_filing_separately" as const };
    expect(jointElectionBox("section_6013h")(undefined, separate)).toBeUndefined();
    expect(separateSpouseGap(separate)).toBeUndefined();
    expect(line14Threshold(separate)).toBe(125000);
  });
});

describe("Form 8960 thresholds and examples", () => {
  it("uses the statutory thresholds by filing status", () => {
    expect(line14Threshold({ filingStatus: "single" })).toBe(200000);
    expect(line14Threshold({ filingStatus: "head_of_household" })).toBe(200000);
    expect(line14Threshold({ filingStatus: "qualifying_surviving_spouse" })).toBe(250000);
  });

  it("Reasonable method allocation example: $60,000 of rent less $3,800 of state tax is $56,200", () => {
    // 38% of the $10,000 deduction is allocated to NII (part-ii-investment-expenses::b07).
    const allocated = roundDollars(10000 * 0.38);
    expect(netInvestmentIncome(60000, allocated)).toBe(56200);
  });

  it("line 8 adds lines 1, 2, 3, 4c, 5d, 6 and 7", () => {
    const lines = accessor({
      "0.line.1": 14000,
      "0.line.2": 18000,
      "0.line.3": 9000,
      "0.line.4c": 0,
      "0.line.5d": 6000,
      "0.line.6": 0,
      "0.line.7": 1500,
    });
    expect(line8(lines, JOINT)).toBe(48500);
  });
});
