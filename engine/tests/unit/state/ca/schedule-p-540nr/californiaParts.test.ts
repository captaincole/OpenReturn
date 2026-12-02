/*
 * Schedule P (540NR) lines 27, 29b to 29r and 31: the stated California part
 * of a Part I line (state/ca/schedule-p-540nr/californiaParts.ts). The pure
 * arithmetic, the bindings on a hand-made form, and the whole return with the
 * made-up mayam as the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS,
  CA_AMT_CALIFORNIA_KEYS,
  CA_AMT_KEYS,
} from "../../../../../src/facts/index.js";
import { CALIFORNIA_PART_BINDINGS } from "../../../../../src/state/ca/schedule-p-540nr/californiaParts.js";
import type { ScheduleP540NRFilingInfo } from "../../../../../src/state/ca/schedule-p-540nr/filingInfo.js";
import type { Bind } from "../../../../../src/state/ca/schedule-p-540nr/fromScheduleP.js";
import {
  californiaAmtiExclusion,
  californiaAmtNolDeduction,
  californiaPartII,
} from "../../../../../src/state/ca/schedule-p-540nr/lines.js";
import { pevinScenario } from "../../../../scenarios/synthetic/pevin/index.js";
import { evaluateReturn, NR, SP } from "./evaluateReturn.js";

describe("line 27 and line 31 arithmetic", () => {
  it("line 27: the California business income; zero or less enters 0 (::line-27-amti-exclusion::b01)", () => {
    expect(californiaAmtiExclusion(16264)).toBe(16264);
    expect(californiaAmtiExclusion(0)).toBe(0);
    expect(californiaAmtiExclusion(-5000)).toBe(0);
  });
  it("line 31: the California AMT NOL, at most 90% of line 30 (::line-31-…::b01)", () => {
    expect(californiaAmtNolDeduction(20000, 150000)).toBe(20000);
    expect(californiaAmtNolDeduction(200000, 150000)).toBe(135000);
    expect(californiaAmtNolDeduction(20000, 0)).toBe(0);
    expect(californiaAmtNolDeduction(20000, -10000)).toBe(0);
  });
  it("lines 28 to 32 with both: a qualified taxpayer's lines plus an NOL", () => {
    const lines = californiaPartII({
      californiaAgi: 38314,
      californiaBusinessIncome: 16264,
      californiaAdjustments: 127950,
      californiaAmtNolCarryover: 200000,
      totalAmti: 154850,
      line23: 62101,
      totalTmt: 4347,
      regularTax: 935,
    });
    expect(lines.line27).toBe(16264);
    expect(lines.line28).toBe(22050);
    expect(lines.line30).toBe(150000);
    expect(lines.line31).toBe(135000);
    expect(lines.line32).toBe(15000);
    expect(lines.line40).toBe(15000);
    expect(lines.line43).toBe(422);
    expect(lines.line45).toBe(0);
  });
});

/* A hand-made Schedule P (540NR): the fields given, everything else blank. */
const run = (
  field: string,
  values: Record<string, unknown>,
  info: Partial<ScheduleP540NRFilingInfo>,
) =>
  (CALIFORNIA_PART_BINDINGS[field] as Bind)(
    values as Parameters<Bind>[0],
    info as ScheduleP540NRFilingInfo,
  );

describe("line 31 needs a regular NOL deduction on Part I line 16 (Part I line 20's test)", () => {
  const LINE_31 = "1.line.31_california_amt_nol_deduction";
  it("with line 16 and a stated California carryover: the lesser of it and 90% of line 30", () => {
    const values = {
      "0.line.16_nol_deductions": 30000,
      "1.line.30_combine_lines_28_and_29": 50000,
    };
    expect(run(LINE_31, values, { caAmtNolCaliforniaCarryover: 60000 })).toBe(45000);
    expect(run(LINE_31, values, { caAmtNolCaliforniaCarryover: 12000 })).toBe(12000);
    expect(run(LINE_31, values, { caAmtNolCaliforniaCarryover: 0 })).toBe(0);
  });
  it("waits while the California carryover is not stated", () =>
    expect(
      run(
        LINE_31,
        { "0.line.16_nol_deductions": 30000, "1.line.30_combine_lines_28_and_29": 50000 },
        {},
      ),
    ).toBeUndefined());
  it("is blank with no regular NOL deduction, even with a carryover stated", () =>
    expect(
      run(
        LINE_31,
        { "1.line.30_combine_lines_28_and_29": 50000 },
        { caAmtNolCaliforniaCarryover: 60000 },
      ),
    ).toBeUndefined());
});

describe("each line 29 item takes its stated California part", () => {
  it("blank when its Part I line is blank, even with a part stated", () =>
    expect(
      run("1.line.29h_depletion", {}, { caAmtCaliforniaParts: { depletion: 400 } }),
    ).toBeUndefined());
  it("a stated 0 is no entry", () =>
    expect(
      run(
        "1.line.29h_depletion",
        { "0.line.13b_depletion": 1100 },
        { caAmtCaliforniaParts: { depletion: 0 } },
      ),
    ).toBeUndefined());
  it("a negative part keeps its sign", () =>
    expect(
      run(
        "1.line.29k_long_term_contracts",
        { "0.line.13e_long_term_contracts": -500 },
        { caAmtCaliforniaParts: { longTermContracts: -350 } },
      ),
    ).toBe(-350));
  it("line 27 is blank without a Part I line 17 (not a qualified taxpayer)", () =>
    expect(
      run("1.line.27_amti_exclusion", {}, { caAmtiExclusionCaliforniaIncome: 16264 }),
    ).toBeUndefined());
});

describe("on the whole return (mayam)", () => {
  const DEPLETION_PART = CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS.depletion;
  const BUSINESS_PART = CA_AMT_CALIFORNIA_KEYS.amtiExclusionBusinessIncome;

  /*
   * Mayam is not a qualified taxpayer (receipts of $1,346,000 with her
   * partnerships). These answers make her one: receipts of her practice only
   * and its California taxable income. A qualified taxpayer's stated Part I
   * adjustments leave out her business items
   * (ca-540nr-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b04);
   * the tests below check only the arithmetic of lines 17, 27 and 28.
   */
  const QUALIFIED = {
    [CA_AMT_KEYS.amtiExclusion]: { aggregateGrossReceipts: 46_000, businessTaxableIncome: 27881 },
    [BUSINESS_PART]: 16264,
  };

  it("every line 29 item holds the stated part; line 29 adds them with the ISO spread", () => {
    const run = evaluateReturn();
    expect(run.value(SP("1.line.27_amti_exclusion"))).toBeUndefined();
    expect(run.value(SP("1.line.28_combine_lines_25_through_27"))).toBe(38314);
    expect(run.value(SP("1.line.29h_depletion"))).toBe(400);
    expect(run.value(SP("1.line.29r_related_adjustments"))).toBe(-400);
    expect(run.value(SP("1.line.29_adjustments_preferences_total"))).toBe(127950);
    expect(run.value(SP("1.line.31_california_amt_nol_deduction"))).toBeUndefined();
  });

  it("a Part I adjustment with no California part is asked, and lines 29 to 45 wait", () => {
    const run = evaluateReturn({ [DEPLETION_PART]: undefined });
    expect(run.pending.pendingFacts).toContain(DEPLETION_PART);
    expect(run.value(SP("1.line.29h_depletion"))).toBeUndefined();
    expect(run.value(SP("1.line.29_adjustments_preferences_total"))).toBeUndefined();
    expect(run.value(SP("1.line.45_alternative_minimum_tax"))).toBeUndefined();
    expect(run.value(NR("2.line.71_alternative_minimum_tax"))).toBeUndefined();
  });

  it("a stated 0 leaves the item blank and line 29 without it", () => {
    const run = evaluateReturn({ [DEPLETION_PART]: 0 });
    expect(run.pending.pendingFacts).not.toContain(DEPLETION_PART);
    expect(run.value(SP("1.line.29h_depletion"))).toBeUndefined();
    expect(run.value(SP("1.line.29_adjustments_preferences_total"))).toBe(127550);
  });

  it("no Part I adjustment: its California part is not asked and the item is blank", () => {
    const run = evaluateReturn({
      [CA_AMT_ADJUSTMENT_KEYS.depletion]: undefined,
      [DEPLETION_PART]: undefined,
    });
    expect(run.pending.pendingFacts).not.toContain(DEPLETION_PART);
    expect(run.value(SP("0.line.13b_depletion"))).toBeUndefined();
    expect(run.value(SP("1.line.29h_depletion"))).toBeUndefined();
  });

  it("a qualified taxpayer: line 17 and line 27 take the business income, line 28 subtracts it", () => {
    const run = evaluateReturn(QUALIFIED);
    expect(run.value(SP("0.line.17_amti_exclusion"))).toBe(27881);
    expect(run.value(SP("1.line.27_amti_exclusion"))).toBe(16264);
    expect(run.value(SP("1.line.28_combine_lines_25_through_27"))).toBe(38314 - 16264);
    expect(run.pending.pendingFacts).not.toContain(BUSINESS_PART);
  });

  it("a qualified taxpayer with no California business income stated: asked, and line 28 waits", () => {
    const run = evaluateReturn({ ...QUALIFIED, [BUSINESS_PART]: undefined });
    expect(run.pending.pendingFacts).toContain(BUSINESS_PART);
    expect(run.value(SP("1.line.27_amti_exclusion"))).toBeUndefined();
    expect(run.value(SP("1.line.28_combine_lines_25_through_27"))).toBeUndefined();
  });

  it("receipts of $1,000,000 or more: no exclusion on either line, and the part is not asked", () => {
    const run = evaluateReturn({
      [CA_AMT_KEYS.amtiExclusion]: {
        aggregateGrossReceipts: 1_000_000,
        businessTaxableIncome: 27881,
      },
      [BUSINESS_PART]: undefined,
    });
    expect(run.pending.pendingFacts).not.toContain(BUSINESS_PART);
    expect(run.value(SP("0.line.17_amti_exclusion"))).toBeUndefined();
    expect(run.value(SP("1.line.27_amti_exclusion"))).toBeUndefined();
    expect(run.value(SP("1.line.28_combine_lines_25_through_27"))).toBe(38314);
  });

  it("line 34c copies Part I line 4 for an itemizer (pevin with home-equity interest)", () => {
    const run = evaluateReturn(
      { [CA_AMT_ADJUSTMENT_KEYS.homeMortgageInterest]: 1500 },
      {},
      pevinScenario,
    );
    expect(run.value(SP("0.line.4_home_mortgage_interest"))).toBe(1500);
    expect(run.value(SP("1.line.34c_home_mortgage_interest"))).toBe(1500);
    expect(run.value(SP("1.line.34_itemized_deductions_part1_total"))).toBe(8705 + 1500);
  });

  it("line 34c is blank without itemized deductions (mayam)", () =>
    expect(
      evaluateReturn({ [CA_AMT_ADJUSTMENT_KEYS.homeMortgageInterest]: 1500 }).value(
        SP("1.line.34c_home_mortgage_interest"),
      ),
    ).toBeUndefined());

  it("a California business loss enters 0 on line 27", () => {
    const run = evaluateReturn({ ...QUALIFIED, [BUSINESS_PART]: -2000 });
    expect(run.value(SP("1.line.27_amti_exclusion"))).toBe(0);
    expect(run.value(SP("1.line.28_combine_lines_25_through_27"))).toBe(38314);
  });
});
