/*
 * Form 6781 box D, line 4 and the Schedule D amounts (plan.ts), limit tests:
 * the box D rule of irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02, b03
 * has no example with numbers.
 */

import { describe, expect, it } from "vitest";
import type { StraddlePositionFactValue } from "../../../../src/facts/index.js";
import { line6Of, netSection1256ContractsLoss } from "../../../../src/federal/6781/lines.js";
import { form6781Plan, type Form6781Inputs } from "../../../../src/federal/6781/plan.js";

const NO_ELECTIONS = {
  mixedStraddle: false,
  straddleByStraddle: false,
  mixedStraddleAccount: false,
};

const inputs = (overrides: Partial<Form6781Inputs>): Form6781Inputs => ({
  rows: [],
  adjustments: [],
  positions: [],
  yearEnd: [],
  filingStatus: "single",
  ...overrides,
});

const row = (amount: number) => ({ account: "Form 1099-B, Test", amount });

const position = (slug: string, value: Partial<StraddlePositionFactValue>) => ({
  key: `capital_gains.straddle_position.${slug}`,
  value: {
    description: slug,
    dateEntered: "01/02/2025",
    dateClosed: "06/30/2025",
    grossSalesPrice: 1000,
    costOrBasis: 1000,
    unrecognizedGainOnOffsettingPositions: 0,
    character: "short_term",
    ...value,
  } as StraddlePositionFactValue,
});

describe("Box D: the net section 1256 contracts loss", () => {
  it("is the loss over $3,000, or $1,500 married filing separately; never below 0", () => {
    expect(netSection1256ContractsLoss(-9000, "single")).toBe(6000);
    expect(netSection1256ContractsLoss(-9000, "married_filing_separately")).toBe(7500);
    expect(netSection1256ContractsLoss(-3000, "single")).toBe(0);
    expect(netSection1256ContractsLoss(-3001, "single")).toBe(1);
    expect(netSection1256ContractsLoss(500, "single")).toBe(0);
  });

  it("line 6 is skipped on a net gain, -0- with nothing to elect or no election", () => {
    expect(line6Of(100, "single", { elects: true, amount: 50 })).toEqual({ kind: "amount" });
    expect(line6Of(-2500, "single", undefined)).toEqual({ kind: "amount", amount: 0 });
    expect(line6Of(0, "single", undefined)).toEqual({ kind: "amount", amount: 0 });
    expect(line6Of(-9000, "single", { elects: false })).toEqual({ kind: "amount", amount: 0 });
  });

  it("asks for the answer with a net loss; an election is a gap (the second limit is not figured)", () => {
    expect(line6Of(-9000, "single", undefined)).toEqual({ kind: "waits", asks: true });
    expect(line6Of(-2500, "married_filing_separately", undefined)).toEqual({
      kind: "waits",
      asks: true,
    });
    const elects = line6Of(-9000, "single", { elects: true });
    expect(elects).toMatchObject({ kind: "gap" });
    expect(elects.kind === "gap" && elects.reason).toContain("carryovers to 2026");
    const withinFirst = line6Of(-9000, "single", { elects: true, amount: 6000 });
    expect(withinFirst.kind === "gap" && withinFirst.reason).toContain("carryovers to 2026");
    const overFirst = line6Of(-9000, "single", { elects: true, amount: 6001 });
    expect(overFirst.kind === "gap" && overFirst.reason).toContain("(6000:");
  });

  /*
   * The review's case: line 5 (12,480), a stated 5,000 within the first limit
   * (9,480). With line 6 at 0, $4,992 short term and $7,488 long term beside
   * $800 of other short-term gain and $7,300 of long-term gain make Schedule D
   * line 16 (4,380): the carryover is 1,380, so the second limit is 1,380, not 5,000.
   */
  it("does not take a stated carryback within the first limit but above the second", () => {
    const line6 = line6Of(-12480, "single", { elects: true, amount: 5000 });
    expect(line6.kind).toBe("gap");
  });

  it("waits on the filing status only when the $1,500 or $3,000 allowance decides", () => {
    expect(line6Of(-1400, undefined, undefined)).toEqual({ kind: "amount", amount: 0 });
    expect(line6Of(-2000, undefined, undefined)).toEqual({ kind: "waits", asks: false });
  });
});

describe("Form 6781 plan: Part I with box D", () => {
  it("a carryback checks box D and makes lines 6 to 9 and Schedule D gaps", () => {
    const plan = form6781Plan(
      inputs({ rows: [row(-9000)], carryback: { elects: true, amount: 2000 } }),
    );
    expect(plan).toMatchObject({ boxD: true, line5: -9000 });
    for (const line of [plan.line6, plan.line7, plan.line8, plan.line9]) {
      expect(line).toMatchObject({ unsupported: true });
    }
    expect(plan.scheduleDLine4).toMatchObject({ unsupported: true });
    expect(plan.scheduleDLine11).toMatchObject({ unsupported: true });
    expect(plan.missing).toEqual([]);
  });

  it("no election: box D unchecked, line 6 is -0-, the whole loss reaches Schedule D", () => {
    const plan = form6781Plan(inputs({ rows: [row(-9000)], carryback: { elects: false } }));
    expect(plan).toMatchObject({ boxD: false, line5: -9000, line6: 0, line7: -9000 });
    expect([plan.scheduleDLine4, plan.scheduleDLine11]).toEqual([-3600, -5400]);
    expect(plan.missing).toEqual([]);
  });

  it("with no answer, lines 6 to 9 and Schedule D wait, and the answer is missing", () => {
    const plan = form6781Plan(inputs({ rows: [row(-9000)] }));
    expect([plan.boxD, plan.line6, plan.line9, plan.scheduleDLine4]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(plan.line5).toBe(-9000);
    expect(plan.missing).toEqual(["capital_gains.form_6781_loss_carryback"]);
  });

  it("an amount above the net loss is a gap that reaches Schedule D", () => {
    const plan = form6781Plan(
      inputs({ rows: [row(-9000)], carryback: { elects: true, amount: 7000 } }),
    );
    expect(plan.line6).toMatchObject({ unsupported: true });
    expect(plan.scheduleDLine11).toMatchObject({ unsupported: true });
  });
});

describe("Form 6781 plan: line 4 and Part II", () => {
  it("line 4 is blank with no item; the stated items add; boxes A to C are unchecked", () => {
    const plan = form6781Plan(inputs({ rows: [row(5000)] }));
    expect([plan.line4, plan.boxA, plan.boxB, plan.boxC, plan.boxD]).toEqual([
      undefined,
      false,
      false,
      false,
      false,
    ]);
    const adjusted = form6781Plan(
      inputs({
        rows: [row(5000)],
        adjustments: [
          {
            key: "capital_gains.form_6781_adjustment.hedge",
            value: { description: "Hedge", amount: -1200.4 },
          },
        ],
      }),
    );
    expect([adjusted.line4, adjusted.line5, adjusted.line7]).toEqual([-1200, 3800, 3800]);
  });

  it("a straddle position asks for the elections; the boxes wait", () => {
    const plan = form6781Plan(inputs({ positions: [position("p", { costOrBasis: 1500 })] }));
    expect(plan.boxA).toBeUndefined();
    expect(plan.missing).toEqual(["capital_gains.form_6781_straddle_elections"]);
    // A short-term row needs no election: lines 11a and Schedule D line 4 do not wait.
    expect([plan.line11a, plan.scheduleDLine4]).toEqual([500, -500]);
  });

  it("a general-rule row waits for the elections and is a gap with one", () => {
    const sixtyForty = position("forward", { costOrBasis: 4000, character: "sixty_forty" });
    expect(form6781Plan(inputs({ positions: [sixtyForty] })).line4).toBeUndefined();
    const elected = form6781Plan(
      inputs({ positions: [sixtyForty], elections: { ...NO_ELECTIONS, mixedStraddle: true } }),
    );
    expect(elected.line4).toMatchObject({ unsupported: true });
    expect(elected.scheduleDLine4).toMatchObject({ unsupported: true });
    const none = form6781Plan(inputs({ positions: [sixtyForty], elections: NO_ELECTIONS }));
    expect([none.partIBase?.line3, none.line4, none.line7, none.line8, none.line9]).toEqual([
      0, -3000, -3000, -1200, -1800,
    ]);
  });

  it("Schedule D lines 4 and 11 are lines 8 and 9 less 11a, 11b plus 13a, 13b", () => {
    const plan = form6781Plan(
      inputs({
        rows: [row(10000)],
        elections: NO_ELECTIONS,
        positions: [
          position("st-loss", { costOrBasis: 3000, unrecognizedGainOnOffsettingPositions: 500 }),
          position("lt-loss", { costOrBasis: 2000, character: "long_term" }),
          position("st-gain", { grossSalesPrice: 1700 }),
          position("lt-gain", { grossSalesPrice: 5000, character: "long_term" }),
        ],
      }),
    );
    expect([plan.line8, plan.line9]).toEqual([4000, 6000]);
    expect([plan.line11a, plan.line11b, plan.line13a, plan.line13b]).toEqual([
      1500, 1000, 700, 4000,
    ]);
    expect([plan.scheduleDLine4, plan.scheduleDLine11]).toEqual([
      4000 - 1500 + 700,
      6000 - 1000 + 4000,
    ]);
  });

  it("a gain position that also states a 2024 loss is a gap, not a dropped gain", () => {
    const both = position("both", { grossSalesPrice: 1700, priorYearDisallowedLoss: 400 });
    const plan = form6781Plan(inputs({ elections: NO_ELECTIONS, positions: [both] }));
    for (const line of [plan.line11a, plan.line11b, plan.line13a, plan.line13b]) {
      expect(line).toMatchObject({ unsupported: true });
    }
    expect(plan.scheduleDLine4).toMatchObject({ unsupported: true });
    const forward = position("forward", {
      grossSalesPrice: 1700,
      priorYearDisallowedLoss: 400,
      character: "sixty_forty",
    });
    const general = form6781Plan(inputs({ elections: NO_ELECTIONS, positions: [forward] }));
    expect(general.line4).toMatchObject({ unsupported: true });
  });

  it("a row that waits blanks lines 11a to 13b and Schedule D", () => {
    const plan = form6781Plan(
      inputs({
        elections: NO_ELECTIONS,
        positions: [
          position("p", { costOrBasis: 1500, unrecognizedGainOnOffsettingPositions: undefined }),
        ],
      }),
    );
    expect([plan.line11a, plan.scheduleDLine4]).toEqual([undefined, undefined]);
    expect(plan.missing).toEqual(["capital_gains.straddle_position.p"]);
  });
});

describe("Form 6781 plan: Part III", () => {
  const held = {
    key: "capital_gains.straddle_year_end_position.stock",
    value: {
      description: "Stock",
      dateAcquired: "01/05/2025",
      fairMarketValue: 9000,
      adjustedBasis: 4000,
    },
  };

  it("prints with a loss on a line 1 row and not with only gains", () => {
    expect(
      form6781Plan(inputs({ rows: [row(-100), row(5000)], yearEnd: [held] })).yearEndRows,
    ).toHaveLength(1);
    expect(form6781Plan(inputs({ rows: [row(5000)], yearEnd: [held] })).yearEndRows).toEqual([]);
  });

  it("changes no other line", () => {
    const without = form6781Plan(inputs({ rows: [row(-100)] }));
    const withRow = form6781Plan(inputs({ rows: [row(-100)], yearEnd: [held] }));
    expect({ ...withRow, yearEndRows: [] }).toEqual(without);
  });
});
