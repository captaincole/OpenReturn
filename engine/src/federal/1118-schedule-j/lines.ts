/*
 * The arithmetic of Schedule J (Form 1118), Part I, in the order of
 * Regulations section 1.904(g)-3 and of the form's lines
 * (irs-1118-schj-inst-2025::sec::specific-instructions::b01): separate
 * limitation losses first (line 2), then foreign losses against U.S. income
 * (line 4), U.S. losses against foreign income (line 5), the recapture of
 * overall foreign losses (line 7), the recharacterization of separate
 * limitation income (line 9, recharacterization.ts) and the recapture of
 * overall domestic losses (line 10). Pure functions on signed whole dollars:
 * a loss or a reduction is negative, as the instructions enter it.
 */

import {
  FORM_1118_SCHEDULE_J_COLUMNS as COLUMNS,
  type Form1118ScheduleJAmounts as Amounts,
  type Form1118ScheduleJColumn as Column,
} from "../../facts/index.js";
import { atLeast, prorateDollars, roundDollars, sum } from "../../money.js";

/* A table of amounts: the row is a category, the column another (lines 2 and 9, Part II). */
export type Grid = Partial<Record<Column, Amounts>>;

/* One line of Part I: columns (i) to (v), and column (vi), U.S. income. */
export interface Line {
  columns: Amounts;
  us?: number;
}

/*
 * Line 7: "50% of all amounts entered on Part I, line 6, columns (i) through
 * (v)" (irs-1118-schj-inst-2025::sec::line-7::b01). Line 10: "50% of the
 * amount entered on Part I, line 6" (::line-10::b01).
 */
export const DEFAULT_RECAPTURE_PERCENTAGE = 50;
const PERCENT = 100;

export const amountIn = (amounts: Amounts | undefined, column: Column): number =>
  amounts?.[column] ?? 0;

/* The columns whose amount is above 0, with the amount. */
export function columnsAbove(amounts: Amounts): Array<[Column, number]> {
  return COLUMNS.filter((column) => amountIn(amounts, column) > 0).map((column) => [
    column,
    amountIn(amounts, column),
  ]);
}

/* The columns whose amount is below 0, with the size of the loss. */
function columnsBelow(amounts: Amounts): Array<[Column, number]> {
  return COLUMNS.filter((column) => amountIn(amounts, column) < 0).map((column) => [
    column,
    -amountIn(amounts, column),
  ]);
}

const totalOf = (pairs: ReadonlyArray<[Column, number]>) => sum(...pairs.map(([, value]) => value));

/*
 * DECISION (2026-11-29, by the author, 1118-schedule-j-1): a pro rata
 * share rounds by running totals, so the shares of one line add up to the
 * amount being allocated and "The numbers entered across any given line
 * should equal zero" (irs-1118-schj-inst-2025::sec::line-2::b02, ::line-5::b01,
 * ::line-7::b01, ::line-9::b02, ::line-10::b01). Each formula, rounded on its
 * own ("(Separate limitation income / Combined separate limitation income
 * ...) x Separate limitation loss being allocated", ::line-2::b01), can miss
 * that sum by a dollar; the note is the only rule for the line as a whole.
 */
export function sharesOf(total: number, weights: ReadonlyArray<[Column, number]>): Amounts {
  const parts = prorateDollars(
    total,
    weights.map(([, weight]) => weight),
  );
  const shares: Amounts = {};
  weights.forEach(([column], index) => {
    if (parts[index] !== 0) shares[column] = parts[index];
  });
  return shares;
}

const negated = (amounts: Amounts): Amounts =>
  Object.fromEntries(Object.entries(amounts).map(([column, value]) => [column, -value]));

/*
 * Line 2. "If the combined separate limitation losses for the tax year do not
 * exceed the combined separate limitation income", each loss is shared by
 * "(Separate limitation income / Combined separate limitation income from all
 * categories with positive income) x Separate limitation loss being
 * allocated"; if they exceed it, by "(Separate limitation loss being allocated
 * / Combined separate limitation losses from all categories with losses) x
 * Separate limitation income in a given category" (irs-1118-schj-inst-2025::sec::line-2::b01,
 * ::b02). The total allocated sits in the row's own column as a positive
 * number; each share is negative in the column of the income it reduced.
 */
export function separateLimitationLosses(line1: Amounts): Grid {
  const losses = columnsBelow(line1);
  const incomes = columnsAbove(line1);
  const combinedLoss = totalOf(losses);
  const combinedIncome = totalOf(incomes);
  if (combinedLoss === 0 || combinedIncome === 0) return {};
  const grid: Grid = {};
  if (combinedLoss <= combinedIncome) {
    for (const [from, loss] of losses)
      grid[from] = { [from]: loss, ...negated(sharesOf(loss, incomes)) };
    return grid;
  }
  for (const [to, income] of incomes) {
    for (const [from, share] of Object.entries(sharesOf(income, losses)) as Array<
      [Column, number]
    >) {
      const row = grid[from] ?? {};
      grid[from] = { ...row, [from]: amountIn(row, from) + share, [to]: -share };
    }
  }
  return grid;
}

/* Each column of a grid added down its rows. */
export function columnSums(grid: Grid): Amounts {
  const sums: Amounts = {};
  for (const row of Object.values(grid)) {
    for (const [column, value] of Object.entries(row ?? {}) as Array<[Column, number]>) {
      sums[column] = amountIn(sums, column) + value;
    }
  }
  return sums;
}

/* Lines added column by column ("Combine lines ..."). */
export function combined(...lines: ReadonlyArray<Line>): Line {
  const columns: Amounts = {};
  for (const column of COLUMNS) {
    const values = lines.map((line) => line.columns[column]);
    if (values.some((value) => value !== undefined)) columns[column] = sum(...values);
  }
  const us = lines.map((line) => line.us);
  return { columns, us: us.some((value) => value !== undefined) ? sum(...us) : undefined };
}

/*
 * Line 4: the foreign losses left on line 3 that "have reduced U.S. source
 * income for the tax year", positive in their columns and in total negative
 * in column (vi) (irs-1118-schj-inst-2025::sec::line-4::b01). The losses
 * reduce U.S. income "to the extent thereof" (Regulations section
 * 1.904(g)-3(d)(2)); when they are more, each loss takes its share of the
 * U.S. income (QUESTIONS.md), and the rest is a net operating loss
 * (::line-2::b04).
 */
export function overallForeignLosses(line3: Line): Line {
  const usIncome = line3.us ?? 0;
  const losses = columnsBelow(line3.columns);
  if (usIncome <= 0 || losses.length === 0) return { columns: {} };
  const used = Math.min(totalOf(losses), usIncome);
  return { columns: sharesOf(used, losses), us: -used };
}

/*
 * Line 5: a U.S. source loss on line 3 shared among the categories with line 3
 * income, "U.S. source loss x (Line 3 income in a given category / Combined
 * line 3 income of all separate categories with income on line 3)", negative
 * in their columns and positive in column (vi); a U.S. loss above the combined
 * income is a net operating loss (irs-1118-schj-inst-2025::sec::line-5::b01).
 */
export function domesticLosses(line3: Line): Line {
  const usLoss = -(line3.us ?? 0);
  const incomes = columnsAbove(line3.columns);
  if (usLoss <= 0 || incomes.length === 0) return { columns: {} };
  const allocated = Math.min(usLoss, totalOf(incomes));
  return { columns: negated(sharesOf(allocated, incomes)), us: allocated };
}

/* A percentage of an amount, in whole dollars. */
const percentOf = (percentage: number, amount: number) =>
  roundDollars((percentage * amount) / PERCENT);

/*
 * Line 7. "The maximum potential recapture amount for the overall foreign loss
 * account in any given category is the smaller of the current year separate
 * limitation income in that category (the applicable amount entered in Part
 * I, line 6), or the balance in the applicable overall foreign loss account";
 * the total is "the smaller of the aggregate amount of maximum potential
 * recapture in all overall foreign loss accounts, or 50% of all amounts
 * entered on Part I, line 6, columns (i) through (v)", shared by each
 * account's maximum (irs-1118-schj-inst-2025::sec::line-7::b01, ::b02).
 * Negative in the columns, the total positive in column (vi).
 */
export function foreignLossRecapture(line6: Line, balances: Amounts, percentage: number): Line {
  const potential: Array<[Column, number]> = columnsAbove(line6.columns)
    .map(([column, income]): [Column, number] => [
      column,
      Math.min(income, amountIn(balances, column)),
    ])
    .filter(([, amount]) => amount > 0);
  if (potential.length === 0) return { columns: {} };
  const limit = atLeast(0, percentOf(percentage, sum(...Object.values(line6.columns))));
  const total = Math.min(totalOf(potential), limit);
  if (total === 0) return { columns: {} };
  return { columns: negated(sharesOf(total, potential)), us: total };
}

/*
 * Line 10. "The total amount of any current year U.S. income subject to
 * recapture is the smaller of the total balance in the applicable overall
 * domestic loss accounts ... or 50% of the amount entered on Part I, line 6",
 * shared "Current year U.S. source income subject to recharacterization x
 * (Amount remaining to be recharacterized as income of a given separate
 * category / Amounts remaining to be recharacterized as income of all separate
 * categories)"; the total is negative in column (vi), each share positive
 * (irs-1118-schj-inst-2025::sec::line-10::b01, ::b02). Line 6, not line 8:
 * the U.S. income is "not increased by any recapture of overall foreign loss
 * accounts" (Regulations section 1.904(g)-3(h)).
 */
export function domesticLossRecapture(line6: Line, balances: Amounts, percentage: number): Line {
  const usIncome = line6.us ?? 0;
  const accounts = columnsAbove(balances);
  if (usIncome <= 0 || accounts.length === 0) return { columns: {} };
  const total = Math.min(totalOf(accounts), percentOf(percentage, usIncome));
  if (total === 0) return { columns: {} };
  return { columns: sharesOf(total, accounts), us: -total };
}
