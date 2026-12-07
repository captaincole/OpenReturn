/*
 * Limit tests with no published source: every line of Part I adds across to
 * zero, each limit holds at its edge, pro rata shares add up to their total,
 * and the balances never go below zero.
 */

import { describe, expect, it } from "vitest";
import type { Form1118ScheduleJAmounts } from "../../../../src/facts/index.js";
import {
  domesticLossRecapture,
  domesticLosses,
  foreignLossRecapture,
  overallForeignLosses,
  separateLimitationLosses,
  sharesOf,
  type Line,
} from "../../../../src/federal/1118-schedule-j/lines.js";
import {
  scheduleJLines,
  type ScheduleJInputs,
} from "../../../../src/federal/1118-schedule-j/parts.js";
import {
  nettedBalances,
  recharacterizedIncome,
} from "../../../../src/federal/1118-schedule-j/recharacterization.js";

const across = (amounts: Form1118ScheduleJAmounts | undefined, us = 0) =>
  Object.values(amounts ?? {}).reduce((total, value) => total + value, us);
const lineAcross = (line: Line) => across(line.columns, line.us ?? 0);

const inputs = (overrides: Partial<ScheduleJInputs>): ScheduleJInputs => ({
  line1: { columns: {}, us: 0 },
  priorBalances: {},
  foreignLossAccounts: {},
  domesticLossAccounts: {},
  foreignLossPercentage: 50,
  domesticLossPercentage: 50,
  ...overrides,
});

describe("pro rata shares", () => {
  it("add up to the total even when each share has cents (thirds)", () => {
    const shares = sharesOf(100, [
      ["section951A", 1],
      ["passive", 1],
      ["general", 1],
    ]);
    expect(shares).toEqual({ section951A: 33, passive: 34, general: 33 });
  });

  it("every row of line 2 adds across to zero", () => {
    const grid = separateLimitationLosses({
      foreignBranch: -1_000,
      passive: 333,
      general: 333,
      other: 334,
    });
    for (const row of Object.values(grid)) expect(across(row)).toBe(0);
  });
});

describe("line 2 at the edge of the combined income", () => {
  it("losses equal to income: every column ends at zero", () => {
    const lines = scheduleJLines(
      inputs({ line1: { columns: { general: -500, passive: 500 }, us: 0 } }),
    );
    expect(lines.line3.columns).toEqual({ general: 0, passive: 0 });
    expect(lines.line4).toEqual({ columns: {} });
  });

  it("losses above income: the loss left is the excess, shared by each loss", () => {
    const grid = separateLimitationLosses({ foreignBranch: -300, general: -100, passive: 200 });
    // Each loss takes its share of the $200: 300/400 and 100/400.
    expect(grid).toEqual({
      foreignBranch: { foreignBranch: 150, passive: -150 },
      general: { general: 50, passive: -50 },
    });
  });

  it("no income: nothing is allocated", () => {
    expect(separateLimitationLosses({ general: -100, passive: 0 })).toEqual({});
  });
});

describe("line 4", () => {
  it("foreign losses above U.S. income use only the U.S. income; the rest stays a loss", () => {
    const line4 = overallForeignLosses({ columns: { general: -300, passive: -100 }, us: 200 });
    expect(line4).toEqual({ columns: { general: 150, passive: 50 }, us: -200 });
    expect(lineAcross(line4)).toBe(0);
  });

  it("no U.S. income: no allocation", () => {
    expect(overallForeignLosses({ columns: { general: -300 }, us: -10 })).toEqual({ columns: {} });
  });
});

describe("line 5", () => {
  it("a U.S. loss above the foreign income reduces each category to zero", () => {
    const line5 = domesticLosses({ columns: { general: 100, passive: 50 }, us: -400 });
    expect(line5).toEqual({ columns: { general: -100, passive: -50 }, us: 150 });
  });
});

describe("line 7 limits", () => {
  it("exactly 50% of line 6: the accounts' maximum and the limit are equal", () => {
    const line7 = foreignLossRecapture(
      { columns: { general: 1_000 }, us: 0 },
      { general: 500 },
      50,
    );
    expect(line7).toEqual({ columns: { general: -500 }, us: 500 });
  });

  it("never more than the category's line 6 income", () => {
    const line7 = foreignLossRecapture(
      { columns: { general: 100, passive: 900 }, us: 0 },
      { general: 5_000 },
      100,
    );
    expect(line7).toEqual({ columns: { general: -100 }, us: 100 });
  });

  it("no income on line 6: no recapture", () => {
    expect(foreignLossRecapture({ columns: { general: 0 }, us: 10 }, { general: 500 }, 50)).toEqual(
      {
        columns: {},
      },
    );
  });
});

describe("line 9", () => {
  it("never more than the category's income, and never more than its balances", () => {
    const grid = recharacterizedIncome(
      { general: 50, passive: 1_000 },
      { general: { passive: 80, other: 20 }, passive: { general: 10 } },
    );
    expect(grid).toEqual({
      general: { general: -50, passive: 40, other: 10 },
      passive: { passive: -10, general: 10 },
    });
  });

  it("netting takes the smaller balance off both", () => {
    expect(nettedBalances({ general: { passive: 200 } }, { passive: { general: 100 } })).toEqual({
      general: { passive: 100 },
    });
    expect(nettedBalances({ general: { passive: 50 } }, { passive: { general: 100 } })).toEqual({
      passive: { general: 50 },
    });
  });
});

describe("line 10 limits", () => {
  it("50% of line 6 U.S. income, shared by the balances", () => {
    const line10 = domesticLossRecapture(
      { columns: {}, us: 1_000 },
      { passive: 600, general: 400 },
      50,
    );
    expect(line10).toEqual({ columns: { passive: 300, general: 200 }, us: -500 });
  });

  it("never more than the balances", () => {
    expect(domesticLossRecapture({ columns: {}, us: 1_000 }, { passive: 100 }, 50)).toEqual({
      columns: { passive: 100 },
      us: -100,
    });
  });

  it("no U.S. income: no recapture", () => {
    expect(domesticLossRecapture({ columns: {}, us: 0 }, { passive: 100 }, 50)).toEqual({
      columns: {},
    });
  });
});

describe("Parts III and IV", () => {
  it("a reduction above the beginning balance limits the recapture, so the ending balance is not below 0", () => {
    const lines = scheduleJLines(
      inputs({
        line1: { columns: { general: 1_000 }, us: 1_000 },
        foreignLossAccounts: { general: { beginning: 300, reductions: 250 } },
        domesticLossAccounts: { general: { beginning: 100, reductions: 100 } },
      }),
    );
    expect(lines.partIII.general).toMatchObject({ "1": 300, "3": 250, "4": 50, "5": 0 });
    expect(lines.partIV.general).toMatchObject({ "1": 100, "3": 100, "4": 0, "6": 0 });
  });

  /*
   * Decision 1118-schedule-j-2: a reduction other than recapture comes off
   * the account before recapture (Regulations section 1.904(f)-1(e)), so the
   * maximum potential recapture of the foreign branch account is 5,500, not
   * its line 1 amount of 6,000, and the shares of line 7 follow it.
   */
  it("a reduction other than recapture lowers the maximum potential recapture", () => {
    const lines = scheduleJLines(
      inputs({
        line1: {
          columns: { section951A: 2_000, foreignBranch: 9_000, passive: -1_500, general: 700 },
          us: 4_000,
        },
        foreignLossAccounts: {
          foreignBranch: { beginning: 6_000, reductions: 500 },
          section951A: { beginning: 300 },
        },
      }),
    );
    expect(lines.line7).toEqual({
      columns: { section951A: -264, foreignBranch: -4_836 },
      us: 5_100,
    });
    expect(lines.partIII.foreignBranch).toMatchObject({
      "1": 6_000,
      "3": 500,
      "4": 4_836,
      "5": 664,
    });
    expect(lines.partIII.section951A).toMatchObject({ "1": 300, "4": 264, "5": 36 });
  });

  it("every line of Part I adds across to zero in a full case", () => {
    const lines = scheduleJLines(
      inputs({
        line1: {
          columns: { section951A: 70, foreignBranch: -33, passive: 41, general: 97, other: 12 },
          us: 777,
        },
        priorBalances: { general: { passive: 9, other: 4 }, passive: { section951A: 100 } },
        foreignLossAccounts: { general: { beginning: 61 }, other: { beginning: 5 } },
        domesticLossAccounts: { passive: { beginning: 333 }, section951A: { beginning: 17 } },
      }),
    );
    for (const line of [lines.line4, lines.line5, lines.line7, lines.line10])
      expect(lineAcross(line)).toBe(0);
    for (const grid of [lines.line2, lines.line9]) {
      for (const row of Object.values(grid)) expect(across(row)).toBe(0);
    }
    const foreignTotal = across(lines.line11);
    const us = (lines.line8.us ?? 0) + (lines.line10.us ?? 0);
    expect(foreignTotal + us).toBe(70 - 33 + 41 + 97 + 12 + 777);
  });

  it("1118-schedule-j-F3: preRecaptureAdditions increase recapturable balance above beginning; otherAdditions do not offset reductions", () => {
    // Joining consolidated member OFL account: beginning 0, preRecaptureAdditions 1,000, $2,000 general income -> recaptures $1,000.
    const joining = scheduleJLines(
      inputs({
        line1: { columns: { general: 2_000 }, us: 0 },
        foreignLossAccounts: { general: { beginning: 0, preRecaptureAdditions: 1_000 } },
      }),
    );
    expect(joining.line7).toEqual({ columns: { general: -1_000 }, us: 1_000 });
    expect(joining.partIII.general).toMatchObject({ "1": 0, "2": 1_000, "4": 1_000, "5": 0 });

    // End-of-year addition (otherAdditions 400) does not offset pre-recapture reduction (400): recapturable is 1,000 - 400 = 600.
    const carryback = scheduleJLines(
      inputs({
        line1: { columns: { general: 1_000, passive: 1_000 }, us: 0 },
        foreignLossAccounts: {
          general: { beginning: 1_000, otherAdditions: 400, reductions: 400 },
        },
      }),
    );
    expect(carryback.line7).toEqual({ columns: { general: -600 }, us: 600 });
    expect(carryback.partIII.general).toMatchObject({
      "1": 1_000,
      "2": 400,
      "3": 400,
      "4": 600,
      "5": 400,
    });

    // Part IV ODL accounts follow the same rule.
    const odl = scheduleJLines(
      inputs({
        line1: { columns: { general: 0 }, us: 2_000 },
        domesticLossAccounts: {
          general: { beginning: 0, preRecaptureAdditions: 500 },
          passive: { beginning: 1_000, otherAdditions: 300, reductions: 600 },
        },
      }),
    );
    // General recapturable = 500, Passive recapturable = 400 (total 900 <= 50% of 2,000 = 1,000).
    expect(odl.line10).toEqual({ columns: { general: 500, passive: 400 }, us: -900 });
    expect(odl.partIV.general).toMatchObject({ "1": 0, "2": 500, "4": 500, "5": 500, "6": 0 });
    expect(odl.partIV.passive).toMatchObject({
      "1": 1_000,
      "2": 300,
      "3": 600,
      "4": 700,
      "5": 400,
      "6": 300,
    });
  });
});
