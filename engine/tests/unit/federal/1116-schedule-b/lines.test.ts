/*
 * Schedule B (Form 1116) arithmetic: the published examples (Sam, Bob, Pub.
 * 514 Examples 1 and 2), then the limits that need no source.
 */

import { describe, expect, it } from "vitest";
import type { ForeignTaxCarryoverByYearValue } from "../../../../src/facts/index.js";
import {
  carrybackAdjustment,
  carrybackWithNoRoom,
  carryoverUsed,
  currentYearLines,
  noPriorYearCarryover,
  pageOneSubtotal,
  priorYearLines,
  rowTotal,
  type CurrentYearLines,
  type PriorYearLines,
  type Row,
} from "../../../../src/federal/1116-schedule-b/lines.js";
import { currentYearExcess } from "../../../../src/federal/1116-schedule-b/schedule.js";
import type { CopyLines } from "../../../../src/federal/1116/copies.js";

const isGap = (value: unknown) => (value as { unsupported?: boolean }).unsupported === true;
const prior = (answer: ForeignTaxCarryoverByYearValue) => priorYearLines(answer) as PriorYearLines;
const current = (line3: Row, excess: number, carryback = 0) =>
  currentYearLines(line3, excess, carryback) as CurrentYearLines;
/* A line 3 row from amounts by year, every other year 0. */
const line3Of = (amounts: Record<string, number>) => prior({ carryover: amounts }).line3;

describe("published examples", () => {
  it("Sam (irs-1116-schb-inst-2025::sec::line-2a::b02): $80 carried, estimate $20, actual $15 → line 2a $5, line 3 col (xii) $85", () => {
    expect(carrybackAdjustment(20, 15)).toBe(5);
    const lines = prior({
      carryover: { "2024": 80 },
      carrybackFrom2024: { estimated: 20, actual: 15 },
    });
    expect(lines.line1.years[9]).toBe(80);
    expect(lines.line2a.years[9]).toBe(5);
    expect(lines.line3.years[9]).toBe(85);
    expect(rowTotal(lines.line3)).toBe(85);
  });

  it("Bob (irs-1116-schb-inst-2025::sec::line-4-2::b01): excess limitation $250 on $80, $60, $130 → $80, $60, $110", () => {
    expect(carryoverUsed([80, 60, 130, 500, 0, 0, 0, 0, 0, 0], 250)).toEqual([
      80, 60, 110, 0, 0, 0, 0, 0, 0, 0,
    ]);
    const lines = current(line3Of({ "2015": 80, "2016": 60, "2017": 130, "2018": 500 }), 250);
    expect(lines.line4.years.slice(0, 4)).toEqual([-80, -60, -110, 0]);
    expect(pageOneSubtotal(lines.line4)).toBe(-250);
    expect(rowTotal(lines.line4)).toBe(-250);
  });

  it("Pub. 514 Example 1 (irs-pub-514-2025::sec::carryback-and-carryover::b02): $200 unused, $100 carried back → $100 carried forward", () => {
    const lines = current(noPriorYearCarryover().line3, -200, 100);
    expect(lines.line6.current).toBe(200);
    expect(lines.line7.current).toBe(-100);
    expect(lines.line8.current).toBe(100);
    expect(rowTotal(lines.line8)).toBe(100);
  });

  it("Pub. 514 Example 2 (carryback-and-carryover::b03): 2021 $50, 2022 $100, 2023 $200, 2025 excess limit $100", () => {
    const lines = current(line3Of({ "2021": 50, "2022": 100, "2023": 200 }), 100);
    expect(lines.line4.years.slice(6, 9)).toEqual([-50, -50, 0]);
    expect(lines.line8.years.slice(6, 9)).toEqual([0, 50, 200]);
    expect(rowTotal(lines.line8)).toBe(250);
  });
});

describe("lines 1 to 3", () => {
  it("line 3 combines line 1 and every line 2, column by column", () => {
    const lines = prior({
      carryover: { "2016": 350, "2019": 420, "2021": 600, "2024": 250 },
      carrybackFrom2024: { estimated: 100, actual: 60 },
      redeterminations: { "2019": -70 },
      otherAdjustments: [{ description: "2021 audit", amounts: { "2021": 30 } }],
    });
    expect(lines.line3.years).toEqual([0, 350, 0, 0, 350, 0, 630, 0, 0, 290]);
    expect(pageOneSubtotal(lines.line3)).toBe(700);
    expect(rowTotal(lines.line3)).toBe(1620);
    // The total of line 3 is the total of line 1 and every line 2.
    const adjustments = [
      lines.line2a,
      lines.line2b,
      ...lines.otherAdjustments.map((each) => each.row),
    ];
    expect(rowTotal(lines.line3)).toBe(
      (rowTotal(lines.line1) ?? 0) +
        adjustments.reduce((total, row) => total + (rowTotal(row) ?? 0), 0),
    );
  });

  it("a line 2 row with no amount is blank in every column, its totals too", () => {
    const lines = prior({ carryover: { "2020": 100 } });
    expect(lines.line2a.years.every((cell) => cell === undefined)).toBe(true);
    expect(rowTotal(lines.line2b)).toBeUndefined();
    expect(pageOneSubtotal(lines.line1)).toBe(100);
  });

  it("an actual carryback above the estimate is a negative line 2a", () => {
    expect(carrybackAdjustment(200, 250)).toBe(-50);
  });

  it("a year taken below 0, or a sixth other adjustment, is a gap", () => {
    expect(
      isGap(priorYearLines({ carryover: { "2020": 50 }, redeterminations: { "2020": -80 } })),
    ).toBe(true);
    const row = { description: "audit", amounts: { "2020": 1 } };
    expect(isGap(priorYearLines({ carryover: {}, otherAdjustments: Array(6).fill(row) }))).toBe(
      true,
    );
    expect(isGap(priorYearLines({ carryover: {}, otherAdjustments: Array(5).fill(row) }))).toBe(
      false,
    );
  });
});

describe("lines 4 to 8", () => {
  const line3 = line3Of({ "2015": 300, "2018": 400, "2022": 500 });

  it("line 4 never uses more than the excess limitation, nor more than line 3", () => {
    for (const excess of [1, 299, 300, 301, 700, 1200, 5000]) {
      const used = -(rowTotal(current(line3, excess).line4) ?? 0);
      expect(used).toBe(Math.min(excess, 1200));
    }
  });

  it("line 8 is lines 3 to 7 combined, and column (i) is the -0- the form prints", () => {
    for (const [excess, carryback] of [
      [700, 0],
      [-900, 400],
      [0, 0],
      [100, 0],
    ]) {
      const lines = current(line3, excess, carryback);
      const rows = [line3, lines.line4, lines.line5, lines.line6, lines.line7];
      expect(rowTotal(lines.line8)).toBe(
        rows.reduce((total, row) => total + (rowTotal(row) ?? 0), 0),
      );
      expect(lines.line8.years[0]).toBe(0);
    }
  });

  it("the 10th year expires: all of it with excess foreign taxes, the unused part with an excess limitation", () => {
    expect(current(line3, -900, 0).line5.years[0]).toBe(-300);
    expect(current(line3, 100, 0).line5.years[0]).toBe(-200);
    expect(current(line3, 700, 0).line5.years[0]).toBe(0);
  });

  it("with no excess either way, lines 4, 6 and 7 are blank and line 8 carries line 3 on", () => {
    const lines = current(line3, 0, 0);
    expect(rowTotal(lines.line4)).toBeUndefined();
    expect(lines.line6.current).toBeUndefined();
    expect(lines.line7.current).toBeUndefined();
    expect(rowTotal(lines.line8)).toBe(900);
  });

  it("line 6 is the excess foreign taxes and line 7 at most line 6; more is a gap", () => {
    expect(current(line3, -900, 900).line8.current).toBe(0);
    expect(isGap(currentYearLines(line3, -900, 901))).toBe(true);
    expect(isGap(currentYearLines(line3, 500, 1))).toBe(true);
  });

  it("a carryback needs room in 2024: nothing on line 1 and no carryback from 2024 (line-7::b01)", () => {
    // jesse: 2024 generated $300 and carried tax back to 2023, so it had excess foreign taxes.
    const jesse = prior({
      carryover: { "2015": 450, "2020": 800, "2024": 300 },
      carrybackFrom2024: { estimated: 200, actual: 250 },
    });
    expect(isGap(carrybackWithNoRoom(jesse, 600))).toBe(true);
    expect(carrybackWithNoRoom(jesse, 0)).toBeUndefined();
    // An older carryover outlived 2024: it took 2024's excess limitation first.
    expect(isGap(carrybackWithNoRoom(prior({ carryover: { "2018": 1 } }), 100))).toBe(true);
    // 2024 carried everything back to 2023, so line 1 is empty but 2024 had excess foreign taxes.
    const allBack = prior({ carryover: {}, carrybackFrom2024: { estimated: 40, actual: 40 } });
    expect(isGap(carrybackWithNoRoom(allBack, 100))).toBe(true);
    expect(carrybackWithNoRoom(noPriorYearCarryover(), 100)).toBeUndefined();
    expect(carrybackWithNoRoom(prior({ carryover: {} }), 100)).toBeUndefined();
  });

  it("an amount entered as a negative number is never -0", () => {
    const lines = current(line3, 300, 0);
    expect(Object.is(lines.line4.years[1], 0)).toBe(true);
    expect(Object.is(lines.line5.years[0], 0)).toBe(true);
  });

  it("currentYearExcess subtracts Form 1116 line 12 (stored as a positive reduction) from current-year taxes (1116-schedule-b-F1)", () => {
    const copy = (line23: number, line8: number, line12: number, line13 = 0) =>
      ({ line23, line8, line12, line13 }) as CopyLines;
    // $1,000 tax (line 9) minus $300 boycott reduction (line 12) = $700 creditable; $900 limit -> $200 excess limitation.
    expect(currentYearExcess(copy(900, 1000, 300, 0))).toBe(200);
    // $1,000 tax minus $300 reduction = $700 creditable; $600 limit -> -$100 excess foreign taxes.
    expect(currentYearExcess(copy(600, 1000, 300, 0))).toBe(-100);
  });
});
