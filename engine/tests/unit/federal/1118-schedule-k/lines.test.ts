/*
 * Schedule K (Form 1118) arithmetic: the published examples first, then the
 * limits that need no source.
 */

import { describe, expect, it } from "vitest";
import { partIIReading } from "../../../../src/federal/1118-schedule-k/figures.js";
import {
  PRIOR_YEAR_COLUMNS,
  reconcile,
  withTotals,
  type CarryoverInputs,
  type ColumnAmounts,
} from "../../../../src/federal/1118-schedule-k/lines.js";
import { PART_II_IDS } from "../../../../src/federal/1118/cells.js";
import type { CopyFigures } from "../../../../src/federal/1118/copy.js";

const years = (entries: Array<[number, number]>) => new Map(entries);

const inputs = (overrides: Partial<CarryoverInputs>): CarryoverInputs => ({
  priorCarryovers: new Map(),
  redeterminations: new Map(),
  otherAdjustments: [],
  currentYearTaxes: 0,
  creditLimitation: 0,
  ...overrides,
});

/* Next year's line 1 is this year's line 8, one column later: column (ii) becomes (i), (xiii) becomes (xii). */
function nextYearCarryovers(line8: ColumnAmounts): Map<number, number> {
  const next = new Map<number, number>();
  const columns = [...PRIOR_YEAR_COLUMNS.map((each) => each.column), "xiii"];
  PRIOR_YEAR_COLUMNS.forEach(({ precedingYear }, index) => {
    const amount = line8[columns[index + 1]];
    if (amount !== undefined && amount > 0) next.set(precedingYear, amount);
  });
  return next;
}

describe("published examples", () => {
  it("Schedule K instructions, line 2a: $80 carried over and a $5 carryback adjustment give $85 (irs-1118-schk-inst-2025::sec::line-2a::b01, ::b02)", () => {
    const { lines } = reconcile(
      inputs({ priorCarryovers: years([[1, 80]]), carrybackAdjustment: 20 - 15 }),
    );
    expect(lines["1"].xii).toBe(80);
    expect(lines["2a"].xii).toBe(5);
    expect(lines["3"].xii).toBe(85);
    expect(lines["3"].xiv).toBe(85);
  });

  it("Schedule K instructions, line 4: $250 of excess limitation uses $80, $60 and $110 (irs-1118-schk-inst-2025::sec::line-4-2::b01, ::b02)", () => {
    const { lines } = reconcile(
      inputs({
        priorCarryovers: years([
          [10, 80],
          [9, 60],
          [8, 130],
          [3, 500],
        ]),
        currentYearTaxes: 1_000,
        creditLimitation: 1_250,
      }),
    );
    expect(lines["4"]).toMatchObject({ i: -80, ii: -60, iii: -110, vii: -250, viii: -250 });
    expect(lines["4"].x).toBeUndefined();
    expect(lines["4"].xiv).toBe(-250);
    expect(lines["8"]).toMatchObject({ iii: 20, x: 500, xiv: 520 });
  });

  it("Pub. 514, Example 1: $200 of unused tax goes back $100 to the year with $100 of excess limit, and $100 carries forward (irs-pub-514-2025::sec::carryback-and-carryover::b02)", () => {
    const { lines } = reconcile(
      inputs({ currentYearTaxes: 500, creditLimitation: 300, priorYearExcessLimitation: 100 }),
    );
    expect(lines["6"]).toMatchObject({ xiii: 200, xiv: 200 });
    expect(lines["7"]).toMatchObject({ xiii: -100, xiv: -100 });
    expect(lines["8"]).toMatchObject({ xiii: 100, xiv: 100 });
  });

  it("Pub. 514, Example 2: 2021's $200 waits for 2024's $150 excess limit, then 2025 takes the last $50 (irs-pub-514-2025::sec::carryback-and-carryover::b03)", () => {
    // 2024's Schedule K: 2021 (3rd preceding) $200, 2022 (2nd) $100, 2023 (1st) $200; limit $550, taxes $400.
    const year2024 = reconcile(
      inputs({
        priorCarryovers: years([
          [3, 200],
          [2, 100],
          [1, 200],
        ]),
        currentYearTaxes: 400,
        creditLimitation: 550,
      }),
    );
    expect(year2024.lines["4"]).toMatchObject({ x: -150, xiv: -150 });
    expect(year2024.lines["8"]).toMatchObject({ x: 50, xi: 100, xii: 200, xiv: 350 });
    // 2025: limit $800, taxes $700, so $100 of excess limit: the last $50 of 2021, then $50 of 2022.
    const year2025 = reconcile(
      inputs({
        priorCarryovers: nextYearCarryovers(year2024.lines["8"]),
        currentYearTaxes: 700,
        creditLimitation: 800,
      }),
    );
    expect(year2025.lines["1"]).toMatchObject({ ix: 50, x: 100, xi: 200 });
    expect(year2025.lines["4"]).toMatchObject({ ix: -50, x: -50, xiv: -100 });
    expect(year2025.lines["8"]).toMatchObject({ ix: 0, x: 50, xi: 200, xiv: 250 });
  });
});

describe("limits", () => {
  const history = years([
    [10, 700],
    [7, 300],
    [4, 900],
    [1, 400],
  ]);

  it("line 4, column (xiv) is never more than the excess limitation, nor the carryover", () => {
    for (const excess of [0, 1, 699, 700, 1_000, 2_300, 5_000]) {
      const { lines } = reconcile(
        inputs({
          priorCarryovers: history,
          currentYearTaxes: 10_000,
          creditLimitation: 10_000 + excess,
        }),
      );
      const used = 0 - (lines["4"].xiv ?? 0);
      expect(used).toBe(Math.min(excess, 2_300));
    }
  });

  it("line 8 of each total column combines lines 3 through 7, and column (i) of line 8 is always 0", () => {
    for (const [taxes, limit] of [
      [100, 600],
      [600, 100],
      [500, 500],
    ]) {
      const { lines } = reconcile(
        inputs({
          priorCarryovers: history,
          currentYearTaxes: taxes,
          creditLimitation: limit,
          priorYearExcessLimitation: 50,
        }),
      );
      const combined = ["3", "4", "5", "6", "7"].reduce(
        (total, line) => total + (lines[line].xiv ?? 0),
        0,
      );
      expect(lines["8"].xiv).toBe(combined);
      expect(lines["8"].i).toBe(0);
    }
  });

  it("excess foreign taxes: no line 4, the 10th year expires on line 5, line 6 is the excess", () => {
    const { lines } = reconcile(
      inputs({ priorCarryovers: history, currentYearTaxes: 1_500, creditLimitation: 1_000 }),
    );
    expect(lines["4"].xiv).toBeUndefined();
    expect(lines["5"]).toMatchObject({ i: -700, vii: -700, viii: -700, xiv: -700 });
    expect(lines["6"].xiii).toBe(500);
    expect(lines["7"].xiii).toBeUndefined();
  });

  it("an excess limitation smaller than column (i): the rest of column (i) expires", () => {
    const { lines } = reconcile(
      inputs({ priorCarryovers: history, currentYearTaxes: 1_000, creditLimitation: 1_250 }),
    );
    expect(lines["4"]).toMatchObject({ i: -250, xiv: -250 });
    expect(lines["5"]).toMatchObject({ i: -450, xiv: -450 });
    expect(lines["6"].xiii).toBeUndefined();
  });

  it("taxes equal to the limitation: nothing used, nothing generated", () => {
    const { lines } = reconcile(
      inputs({ priorCarryovers: history, currentYearTaxes: 800, creditLimitation: 800 }),
    );
    expect(lines["4"].xiv).toBeUndefined();
    expect(lines["6"].xiv).toBeUndefined();
    expect(lines["5"].i).toBe(-700);
  });

  it("line 7 is never more than line 6, nor than the first preceding year's excess limitation", () => {
    const small = reconcile(
      inputs({
        currentYearTaxes: 1_100,
        creditLimitation: 1_000,
        priorYearExcessLimitation: 5_000,
      }),
    );
    expect(small.lines["7"].xiii).toBe(-100);
    expect(small.lines["8"].xiii).toBe(0);
    const none = reconcile(inputs({ currentYearTaxes: 1_100, creditLimitation: 1_000 }));
    expect(none.lines["7"].xiii).toBeUndefined();
    expect(none.lines["8"].xiii).toBe(100);
  });

  it("a negative line 3 is reported, not used", () => {
    const { negativeColumn } = reconcile(
      inputs({ priorCarryovers: years([[6, 100]]), redeterminations: years([[6, -150]]) }),
    );
    expect(negativeColumn).toBe("v");
  });

  it("the totals: column (vii) adds (i) to (vi), (viii) repeats it, (xiv) adds (viii) to (xiii)", () => {
    const row = withTotals({ i: 1, iii: 2, vi: 4, ix: 8, xii: 16, xiii: 32 });
    expect(row).toMatchObject({ vii: 7, viii: 7, xiv: 63 });
    expect(withTotals({}).xiv).toBeUndefined();
  });

  it("amounts round to whole dollars", () => {
    const { lines } = reconcile(inputs({ priorCarryovers: years([[2, 100.5]]) }));
    expect(lines["1"].xi).toBe(101);
  });
});

describe("what Form 1118, Schedule B, Part II gives (decisions 1118-schedule-k-1 and -2)", () => {
  // Part II: 1a 20,000, 1b 1,000, 2 30,000, 3 4,000, 4 −500, 11 48,000, 12 2,500, 13 50,500.
  const part2: Record<string, number> = {
    "1a": 20_000,
    "1b": 1_000,
    "2": 30_000,
    "3": 4_000,
    "4": -500,
    "11": 48_000,
    "12": 2_500,
    "13": 50_500,
  };
  const copy: CopyFigures = {
    key: "corporate_ftc.category.general",
    code: "GEN",
    line14: undefined,
    cells: Object.fromEntries(
      Object.entries(part2).map(([line, amount]) => [PART_II_IDS[line], amount]),
    ),
  };

  it("the taxes take line 3 off, and the limitation is line 13, with the section 960(c) increase", () => {
    expect(partIIReading(copy)).toEqual({
      currentYearTaxes: 46_500,
      creditLimitation: 50_500,
      statedCarryover: 0,
    });
  });

  it("an excess limitation of 4,000, not line 11's 1,500: 2016's 3,000, then 1,000 of 2020", () => {
    const reading = partIIReading(copy);
    if (reading === undefined || "gap" in reading) throw new Error("no reading");
    const { lines } = reconcile(
      inputs({
        priorCarryovers: years([
          [9, 3_000],
          [5, 5_000],
        ]),
        ...reading,
      }),
    );
    expect(lines["4"]).toMatchObject({ ii: -3_000, vi: -1_000, vii: -4_000, xiv: -4_000 });
    expect(lines["8"]).toMatchObject({ vi: 4_000, vii: 4_000, xiv: 4_000 });
  });
});
