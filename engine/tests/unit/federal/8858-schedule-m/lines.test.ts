/*
 * Schedule M (Form 8858) arithmetic: each stated amount translated by the
 * divide-by convention, and the two totals the form defines. The instructions
 * give no example with numbers for Schedule M; the one translation example of
 * Form 8858 (irs-8858-inst-2025::sec::other-reporting-requirements::b01, b02)
 * checks the division.
 */

import { describe, expect, it } from "vitest";
import type { ScheduleMColumnAmounts } from "../../../../src/facts/index.js";
import {
  columnLines,
  PAID_LINES,
  PAID_TOTAL_LINE,
  RECEIVED_LINES,
  RECEIVED_TOTAL_LINE,
} from "../../../../src/federal/8858-schedule-m/lines.js";
import { sum, type UnitsPerDollar } from "../../../../src/money.js";

const rate = (value: number) => value as UnitsPerDollar;
const ONE = rate(1);

describe("translation (irs-8858-inst-2025::sec::other-reporting-requirements::b02)", () => {
  it("the instructions' example: 30,255,400 yen divided by 105.7846 is $286,009", () => {
    const lines = columnLines({ salesOfInventory: 30255400 }, rate(105.7846));
    expect(lines[1]).toBe(286009);
    expect(lines[RECEIVED_TOTAL_LINE]).toBe(286009);
  });

  it("each line rounds to the nearest dollar before the total adds it", () => {
    // 4,200 / 1.398 = 3,004.29 and 2,500 / 1.398 = 1,788.27: the total is 4,792, not 4,793 (6,700 / 1.398 = 4,792.56).
    const lines = columnLines({ commissionsReceived: 4200, otherReceived: 2500 }, rate(1.398));
    expect(lines[4]).toBe(3004);
    expect(lines[9]).toBe(1788);
    expect(lines[RECEIVED_TOTAL_LINE]).toBe(4792);
  });

  it("the U.S. dollar at par rounds the stated amount to whole dollars", () => {
    expect(columnLines({ interestPaid: 1249.5 }, ONE)[17]).toBe(1250);
  });
});

describe("the totals (irs-8858-schm-face-2025::sec::face-page-1::b03, b04)", () => {
  const every: ScheduleMColumnAmounts = Object.fromEntries(
    [...RECEIVED_LINES, ...PAID_LINES].map(({ line, field }) => [field, line * 100]),
  );
  const lines = columnLines(
    { ...every, largestAmountBorrowed: 7000, largestAmountLoaned: 9000 },
    ONE,
  );

  it("line 10 adds lines 1 through 9", () => {
    const parts = RECEIVED_LINES.map(({ line }) => lines[line] as number);
    expect(lines[RECEIVED_TOTAL_LINE]).toBe(sum(...parts));
    expect(lines[RECEIVED_TOTAL_LINE]).toBe(4500);
  });

  it("line 19 adds lines 11 through 18", () => {
    expect(lines[PAID_TOTAL_LINE]).toBe(11600);
  });

  it("lines 20 and 21 are balances: in no total", () => {
    expect(lines[20]).toBe(7000);
    expect(lines[21]).toBe(9000);
    expect(lines[RECEIVED_TOTAL_LINE]).toBe(4500);
    expect(lines[PAID_TOTAL_LINE]).toBe(11600);
  });
});

describe("blank and zero", () => {
  it("no amount: every line blank, the totals too", () => {
    const lines = columnLines({}, ONE);
    for (let line = 1; line <= 21; line += 1) expect(lines[line]).toBeUndefined();
  });

  it("a stated 0 prints 0 and its total prints 0", () => {
    const lines = columnLines({ salesOfInventory: 0 }, ONE);
    expect(lines[1]).toBe(0);
    expect(lines[RECEIVED_TOTAL_LINE]).toBe(0);
    expect(lines[PAID_TOTAL_LINE]).toBeUndefined();
  });

  it("only paid lines: line 10 is blank, line 19 adds them", () => {
    const lines = columnLines({ compensationPaid: 500, commissionsPaid: 250 }, ONE);
    expect(lines[RECEIVED_TOTAL_LINE]).toBeUndefined();
    expect(lines[PAID_TOTAL_LINE]).toBe(750);
  });
});
