/*
 * Schedule J's pure arithmetic (federal/5471-schedule-j/lines.ts): the two
 * published examples with numbers, the figured lines and column (f), the
 * figured column (d) cells, the sign rules, the TOTAL Schedule J and Part II.
 */

import { describe, expect, it } from "vitest";
import type { ScheduleJCategory } from "../../../../src/facts/index.js";
import {
  AMOUNT_COLUMNS,
  categoryEntries,
  COLUMN_F_TERMS,
  ENTRY_LINES,
  line9ColumnFWithScheduleR,
  PART_I_LINES,
  partIGrid,
  partIILines,
  totalEntries,
  withLine3FromScheduleH,
  type Cell,
} from "../../../../src/federal/5471-schedule-j/lines.js";
import { sum } from "../../../../src/money.js";

const grid = (lines: ScheduleJCategory["lines"]) =>
  partIGrid(categoryEntries({ code: "GEN", lines }));
const isGap = (cell: Cell) => typeof cell === "object";

describe("published examples", () => {
  it("line 6 example: CFC2 reports the $40 PTEP distribution on line 4 and the $4 tax on line 6, column (e)(x) (irs-5471-inst-2025::sec::line-6-6::b02)", () => {
    const part = grid({ "4": { e_x: 40 }, "6": { e_x: -4 } });
    expect(part["4"].e_x).toBe(40);
    expect(part["6"].e_x).toBe(-4);
    expect(part["7"].e_x).toBe(36);
    expect(part["7"].f).toBe(36);
    expect(part["14"].e_x).toBe(36);
    expect(part["14"].f).toBe(36);
  });

  it("Schedule P example: Corporation A reports only its $20x of section 951A PTEP on line 8, out of $100x of E&P (irs-5471-inst-2025::sec::schedule-p::b03)", () => {
    const part = grid({ "3": { a: 100 }, "8": { a: -20, e_viii: 20 } });
    expect(part["8"].f).toBe(0);
    expect(part["14"].a).toBe(80);
    expect(part["14"].e_viii).toBe(20);
    expect(part["14"].f).toBe(100);
  });

  it("Schedule P example, the next year: Corporation B's $50x moves on line 1b from column (a) to column (e)(viii) (::schedule-p::b03)", () => {
    const part = grid({ "1a": { a: 80, e_viii: 20 }, "1b": { a: -50, e_viii: 50 } });
    expect(part["1c"].a).toBe(30);
    expect(part["1c"].e_viii).toBe(70);
    expect(part["1c"].f).toBe(100);
  });
});

describe("the figured lines", () => {
  const lines: ScheduleJCategory["lines"] = {
    "1a": { a: 1000, b: 500, d: -50, e_x: 200 },
    "1b": { a: 10 },
    "2a": { a: -20 },
    "2b": { d: -5 },
    "3": { a: 300 },
    "4": { e_x: 40 },
    "5a": { b: -30 },
    "5b": { b: 30 },
    "6": { a: -1 },
    "8": { a: -100, e_x: 100 },
    "9": { e_x: -60 },
    "10": { e_x: -10, e_iii: 10 },
    "11": { a: -15, e_iii: 15 },
    "12": { b: -2 },
    "13": { b: -7 },
  };
  const part = grid(lines);

  it("line 1c combines lines 1a and 1b", () => {
    expect(part["1c"].a).toBe(1010);
    expect(part["1c"].b).toBe(500);
  });

  it("line 7 combines lines 1c through 6; line 14 combines lines 7 through 13", () => {
    expect(part["7"].a).toBe(1010 - 20 + 300 - 1);
    expect(part["14"].a).toBe(1289 - 100 - 15);
    expect(part["7"].b).toBe(500 - 30 + 30);
    expect(part["14"].b).toBe(500 - 2 - 7);
    expect(part["14"].e_x).toBe(200 + 40 + 100 - 60 - 10);
    expect(part["14"].e_iii).toBe(25);
  });

  it("column (d) of lines 2a, 5b and 13 is the other columns' amount with the other sign (::line-2a-3::b01, ::line-5b-3::b01, ::line-13-2::b01)", () => {
    expect(part["2a"].d).toBe(20);
    expect(part["5b"].d).toBe(-30);
    expect(part["13"].d).toBe(7);
    expect(part["7"].d).toBe(-50 + 20 - 5 - 30);
    expect(part["14"].d).toBe(-65 + 7);
  });

  it("a stated column (d) on a figured cell is not read", () => {
    expect(grid({ "13": { b: -7, d: 999 } })["13"].d).toBe(7);
  });

  it("column (f) of every line adds (a), (b), (c) and (e), never (d) (::part-i-accumulated-e-p-of-controlled-foreign::b08)", () => {
    for (const line of PART_I_LINES) {
      const cells = COLUMN_F_TERMS.map((column) => part[line][column]);
      const numbers = cells.filter((cell): cell is number => typeof cell === "number");
      const expected = numbers.length === 0 ? undefined : sum(...numbers);
      expect(part[line].f, line).toBe(expected);
    }
    expect(part["2a"].f).toBe(-20);
  });

  it("line 14 column (f) equals line 1c column (f) plus every movement (a total equals its parts)", () => {
    const movements = ["2a", "2b", "3", "4", "5a", "5b", "6", "8", "9", "10", "11", "12", "13"];
    const moved = movements.map((line) => part[line as "3"].f as number | undefined);
    expect(part["14"].f).toBe((part["1c"].f as number) + sum(...moved));
  });
});

describe("blank and zero", () => {
  it("no amounts: every cell blank, except line 14 column (f), which prints 0 (::who-must-file::b01)", () => {
    const part = grid({});
    for (const line of PART_I_LINES) {
      for (const column of AMOUNT_COLUMNS) expect(part[line][column]).toBeUndefined();
    }
    expect(part["7"].f).toBeUndefined();
    expect(part["14"].f).toBe(0);
  });

  it("amounts round to whole units before they add", () => {
    const part = grid({ "3": { a: 100.5 }, "6": { a: 0.4 } });
    expect(part["3"].a).toBe(101);
    expect(part["6"].a).toBe(0);
    expect(part["14"].a).toBe(101);
  });
});

describe("amounts the instructions do not allow", () => {
  it("line 3 never has an amount in column (e) (::line-3-4::b01); the gap carries to line 7, line 14 and column (f)", () => {
    const part = grid({ "3": { a: 100, e_x: 5 } });
    expect(isGap(part["3"].e_x)).toBe(true);
    expect(isGap(part["7"].e_x)).toBe(true);
    expect(isGap(part["14"].f)).toBe(true);
    expect(part["14"].a).toBe(100);
  });

  it("a zero in line 3 column (e) prints blank", () => {
    expect(grid({ "3": { e_x: 0 } })["3"].e_x).toBeUndefined();
  });

  it("line 9 distributions are negative numbers (::line-9-3::b01): a positive one is a gap", () => {
    expect(isGap(grid({ "9": { a: 500 } })["9"].a)).toBe(true);
    expect(grid({ "9": { a: -500 } })["9"].a).toBe(-500);
    expect(grid({ "9": { a: 0 } })["9"].a).toBe(0);
  });

  it("line 4 is positive; line 8 is negative in (a) to (c) and positive in (e)(vi) to (e)(x); line 10 the other way round", () => {
    expect(isGap(grid({ "4": { e_x: -1 } })["4"].e_x)).toBe(true);
    expect(isGap(grid({ "8": { a: 1 } })["8"].a)).toBe(true);
    expect(isGap(grid({ "8": { e_viii: -1 } })["8"].e_viii)).toBe(true);
    expect(isGap(grid({ "10": { e_vi: 1 } })["10"].e_vi)).toBe(true);
    expect(isGap(grid({ "10": { e_i: -1 } })["10"].e_i)).toBe(true);
    expect(isGap(grid({ "11": { e_iii: -1 } })["11"].e_iii)).toBe(true);
    expect(isGap(grid({ "13": { a: 1 } })["13"].a)).toBe(true);
  });

  it("line 5a column (d) and combined line 1c column (d) must be non-positive (::line-5a-2::b01, ::lines-1a-through-1c::b01)", () => {
    const line5a = grid({ "5a": { d: 10000 } });
    expect(isGap(line5a["5a"].d)).toBe(true);
    expect(isGap(line5a["7"].d)).toBe(true);
    expect(isGap(line5a["14"].d)).toBe(true);
    expect(grid({ "5a": { d: -10000 } })["5a"].d).toBe(-10000);

    const line1c = grid({ "1a": { d: -5000 }, "1b": { d: 15000 } });
    expect(isGap(line1c["1c"].d)).toBe(true);
    expect(isGap(line1c["7"].d)).toBe(true);
    expect(isGap(line1c["14"].d)).toBe(true);
    expect(grid({ "1a": { d: -5000 }, "1b": { d: 5000 } })["1c"].d).toBe(0);
  });

  it("every stated line accepts an amount in a column with no sign rule", () => {
    for (const line of ENTRY_LINES) {
      if (line === "3") continue;
      expect(isGap(grid({ [line]: { e_x: 0 } })[line].e_x), line).toBe(false);
    }
  });
});

describe("the TOTAL Schedule J (::schedule-j::b03)", () => {
  const general: ScheduleJCategory = { code: "GEN", lines: { "1a": { a: 100 }, "9": { a: -10 } } };
  const passive: ScheduleJCategory = {
    code: "PAS",
    lines: { "1a": { a: 50, e_x: 5 }, "13": { b: -2 } },
  };
  const total = partIGrid(totalEntries([general, passive].map(categoryEntries)));

  it("adds every line and column of the other Schedules J", () => {
    expect(total["1a"].a).toBe(150);
    expect(total["1a"].e_x).toBe(5);
    expect(total["9"].a).toBe(-10);
    expect(total["13"].d).toBe(2);
    expect(total["14"].a).toBe(140);
    expect(total["14"].f).toBe(140 - 2 + 5);
  });

  it("equals the sum of the categories' figured lines", () => {
    const own = [general, passive].map((category) => partIGrid(categoryEntries(category)));
    expect(total["14"].f).toBe((own[0]!["14"].f as number) + (own[1]!["14"].f as number));
  });

  it("a gap in one category is a gap on the TOTAL", () => {
    const wrong: ScheduleJCategory = { code: "PAS", lines: { "9": { a: 3 } } };
    const withGap = partIGrid(totalEntries([general, wrong].map(categoryEntries)));
    expect(isGap(withGap["9"].a)).toBe(true);
  });
});

describe("Part II (irs-5471-schj-face-2025, page 3)", () => {
  it("line 4 combines lines 1 through 3", () => {
    const part = partIILines({ beginningBalance: 60000, additions: 10000, subtractions: -25000 });
    expect(part).toEqual({ line1: 60000, line2: 10000, line3: -25000, line4: 45000 });
  });

  it("no amounts: lines 1 to 3 blank, line 4 is 0", () => {
    expect(partIILines({})).toEqual({
      line1: undefined,
      line2: undefined,
      line3: undefined,
      line4: 0,
    });
  });

  it("a positive subtraction or a negative addition is a gap, and so is line 4", () => {
    const part = partIILines({ beginningBalance: 100, subtractions: 25 });
    expect(isGap(part.line3)).toBe(true);
    expect(isGap(part.line4)).toBe(true);
    expect(isGap(partIILines({ additions: -1 }).line2)).toBe(true);
  });
});

describe("the lines another schedule supplies (sources.ts)", () => {
  it("line 3 from Schedule H: column (a) only, the stated line 3 not read", () => {
    const stated = categoryEntries({ code: "GEN", lines: { "3": { a: 5, b: 7 } } });
    const line3 = partIGrid(withLine3FromScheduleH(stated, 410000))["3"];
    expect([line3.a, line3.b, line3.f]).toEqual([410000, undefined, 410000]);
  });

  it.each([
    ["agrees", -170000, 170000, -170000],
    ["no distribution on either", undefined, 0, undefined],
    ["Schedule R waits", -170000, undefined, undefined],
  ] as const)("line 9 column (f) with Schedule R: %s", (_, own, total, expected) => {
    expect(line9ColumnFWithScheduleR(own, total)).toBe(expected);
  });

  it("line 9 column (f) with Schedule R: a different total is a gap", () => {
    expect(isGap(line9ColumnFWithScheduleR(-100000, 170000))).toBe(true);
    expect(isGap(line9ColumnFWithScheduleR(undefined, 50))).toBe(true);
  });
});
