/*
 * The published examples with numbers, each named by its source: Examples 1
 * to 4 of the Instructions for Schedule J (Form 1118) and Examples 1 to 6 of
 * Regulations section 1.904(g)-3(k), whose Year 2 amounts are Part I line 1
 * after the net operating loss step.
 */

import { describe, expect, it } from "vitest";
import { separateLimitationLosses } from "../../../../src/federal/1118-schedule-j/lines.js";
import {
  scheduleJLines,
  type ScheduleJInputs,
} from "../../../../src/federal/1118-schedule-j/parts.js";

const inputs = (overrides: Partial<ScheduleJInputs>): ScheduleJInputs => ({
  line1: { columns: {}, us: 0 },
  priorBalances: {},
  foreignLossAccounts: {},
  domesticLossAccounts: {},
  foreignLossPercentage: 50,
  domesticLossPercentage: 50,
  ...overrides,
});

describe("Instructions for Schedule J (Form 1118)", () => {
  // irs-1118-schj-inst-2025::sec::line-2::b04, ::b05
  it("Example 1: a $2,000 general loss against $4,000 passive and $1,000 resourced income", () => {
    const lines = scheduleJLines(
      inputs({ line1: { columns: { general: -2000, passive: 4000, other: 1000 }, us: 0 } }),
    );
    expect(lines.line2).toEqual({ general: { general: 2000, passive: -1600, other: -400 } });
    expect(lines.line3.columns).toEqual({ passive: 2400, general: 0, other: 600 });
  });

  // irs-1118-schj-inst-2025::sec::part-ii::b02
  it("Example 4: the year-end balances of Example 1 with no earlier balance", () => {
    const lines = scheduleJLines(
      inputs({ line1: { columns: { general: -2000, passive: 4000, other: 1000 }, us: 0 } }),
    );
    expect(lines.partII).toEqual({ general: { passive: 1600, other: 400 } });
  });

  // irs-1118-schj-inst-2025::sec::line-7::b04 to ::b06
  it("Example 2: recapture of $700 shared $420 general and $280 passive", () => {
    const lines = scheduleJLines(
      inputs({
        line1: { columns: { general: 1000, passive: 400 }, us: 0 },
        foreignLossAccounts: { general: { beginning: 600 }, passive: { beginning: 800 } },
      }),
    );
    expect(lines.line7).toEqual({ columns: { general: -420, passive: -280 }, us: 700 });
    expect(lines.partIII.general).toMatchObject({ "1": 600, "4": 420, "5": 180 });
    expect(lines.partIII.passive).toMatchObject({ "1": 800, "4": 280, "5": 520 });
  });

  // irs-1118-schj-inst-2025::sec::line-9::b02 to ::b04
  it("Example 3: $1,500 of later general income recharacterized $1,200 passive and $300 resourced", () => {
    const lines = scheduleJLines(
      inputs({
        line1: { columns: { general: 1500 }, us: 0 },
        priorBalances: { general: { passive: 1600, other: 400 } },
      }),
    );
    expect(lines.line8.columns.general).toBe(1500);
    expect(lines.line9).toEqual({ general: { general: -1500, passive: 1200, other: 300 } });
    expect(lines.partII).toEqual({ general: { passive: 400, other: 100 } });
    expect(lines.line11).toEqual({ general: 0, passive: 1200, other: 300 });
  });
});

describe("Regulations section 1.904(g)-3(k)", () => {
  // cfr-26-2025::sec::s1.904(g)-3::k-1-ii
  it("Example 1: a $90 U.S. loss shared $30 foreign branch and $60 passive", () => {
    const lines = scheduleJLines(
      inputs({ line1: { columns: { foreignBranch: 100, passive: 200 }, us: -90 } }),
    );
    expect(lines.line5).toEqual({ columns: { foreignBranch: -30, passive: -60 }, us: 90 });
    expect(lines.partIV.foreignBranch).toMatchObject({ "2": 30, "6": 30 });
    expect(lines.partIV.passive).toMatchObject({ "2": 60, "6": 60 });
  });

  // cfr-26-2025::sec::s1.904(g)-3::k-2-ii
  it("Example 2: $100 of the passive loss offsets foreign branch income, $200 offsets U.S. income", () => {
    const lines = scheduleJLines(
      inputs({ line1: { columns: { foreignBranch: 100, passive: -300 }, us: 400 } }),
    );
    expect(lines.line2).toEqual({ passive: { passive: 100, foreignBranch: -100 } });
    expect(lines.line4).toEqual({ columns: { passive: 200 }, us: -200 });
    expect(lines.line6).toEqual({ columns: { foreignBranch: 0, passive: 0 }, us: 200 });
    expect(lines.partII).toEqual({ passive: { foreignBranch: 100 } });
    expect(lines.partIII.passive).toMatchObject({ "1": 0, "2": 200, "5": 200 });
  });

  // cfr-26-2025::sec::s1.904(g)-3::k-3-ii-B
  it("Example 3: two foreign losses fully offset U.S. income and open two accounts", () => {
    const lines = scheduleJLines(
      inputs({ line1: { columns: { foreignBranch: -150, passive: -250 }, us: 400 } }),
    );
    expect(lines.line2).toEqual({});
    expect(lines.line4).toEqual({ columns: { foreignBranch: 150, passive: 250 }, us: -400 });
    expect(lines.partIII.foreignBranch?.["5"]).toBe(150);
    expect(lines.partIII.passive?.["5"]).toBe(250);
  });

  // cfr-26-2025::sec::s1.904(g)-3::k-4-ii-B
  it("Example 4: a $200 U.S. loss offsets $100 in each category", () => {
    const lines = scheduleJLines(
      inputs({ line1: { columns: { foreignBranch: 100, passive: 100 }, us: -200 } }),
    );
    expect(lines.line5).toEqual({ columns: { foreignBranch: -100, passive: -100 }, us: 200 });
    expect(lines.line6.us).toBe(0);
  });

  // cfr-26-2025::sec::s1.904(g)-3::k-5-ii-B
  it("Example 5: the passive loss first, then the U.S. loss, against foreign branch income", () => {
    const lines = scheduleJLines(
      inputs({ line1: { columns: { foreignBranch: 400, passive: -300 }, us: -100 } }),
    );
    expect(lines.line2).toEqual({ passive: { passive: 300, foreignBranch: -300 } });
    expect(lines.line5).toEqual({ columns: { foreignBranch: -100 }, us: 100 });
    expect(lines.partII).toEqual({ passive: { foreignBranch: 300 } });
    expect(lines.partIV.foreignBranch?.["2"]).toBe(100);
  });

  // cfr-26-2025::sec::s1.904(g)-3::k-6-ii-A to ::k-6-ii-E
  it("Example 6: netting, then the recapture of all three accounts in order", () => {
    const lines = scheduleJLines(
      inputs({
        line1: { columns: { foreignBranch: 400, passive: -100 }, us: 600 },
        priorBalances: { foreignBranch: { passive: 200 } },
        foreignLossAccounts: { foreignBranch: { beginning: 200 } },
        domesticLossAccounts: { passive: { beginning: 400 } },
      }),
    );
    expect(lines.line7).toEqual({ columns: { foreignBranch: -150 }, us: 150 });
    expect(lines.line9).toEqual({ foreignBranch: { foreignBranch: -100, passive: 100 } });
    expect(lines.line10).toEqual({ columns: { passive: 300 }, us: -300 });
    // Table 15: foreign branch $50, passive $400, U.S. $450.
    expect(lines.line11).toEqual({ foreignBranch: 50, passive: 400 });
    expect((lines.line8.us ?? 0) + (lines.line10.us ?? 0)).toBe(450);
    // Table 16: OFL $50, both SLL accounts $0, ODL $100.
    expect(lines.partIII.foreignBranch?.["5"]).toBe(50);
    expect(lines.partII).toEqual({});
    expect(lines.partIV.passive).toMatchObject({ "1": 400, "5": 300, "6": 100 });
  });
});

describe("line 2 when the losses exceed the income", () => {
  it("each income is split among the losses, and the excess stays a loss", () => {
    expect(separateLimitationLosses({ foreignBranch: 100, passive: -300 })).toEqual({
      passive: { passive: 100, foreignBranch: -100 },
    });
  });
});
