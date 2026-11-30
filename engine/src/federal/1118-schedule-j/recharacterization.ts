/*
 * Separate limitation loss accounts (section 904(f)(5)): the balances of
 * future income that must be recharacterized, Part I line 9 and Part II of
 * Schedule J (Form 1118). A grid's row is the category whose loss reduced
 * another category's income; its column is that other category. Amounts are
 * positive balances, except the signed entries of line 9.
 */

import {
  FORM_1118_SCHEDULE_J_COLUMNS as COLUMNS,
  type Form1118ScheduleJAmounts as Amounts,
  type Form1118ScheduleJColumn as Column,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { amountIn, columnsAbove, sharesOf, type Grid } from "./lines.js";

const cellOf = (grid: Grid, row: Column, column: Column) => amountIn(grid[row], column);

/* A grid with only the cells above 0, and no row left empty. */
function withoutZeros(cells: ReadonlyArray<[Column, Column, number]>): Grid {
  const grid: Grid = {};
  for (const [row, column, value] of cells) {
    if (value !== 0) grid[row] = { ...grid[row], [column]: value };
  }
  return grid;
}

/* Every cell off the diagonal, row by row. */
function offDiagonal(): Array<[Column, Column]> {
  return COLUMNS.flatMap((row) =>
    COLUMNS.filter((column) => column !== row).map((column): [Column, Column] => [row, column]),
  );
}

/* This year's line 2 shares as balances: the share of row j's loss that reduced column k's income. */
export function currentAllocations(line2: Grid): Grid {
  return withoutZeros(
    offDiagonal().map(([row, column]) => [row, column, -cellOf(line2, row, column)]),
  );
}

/*
 * Part II steps 1 and 2: "Add the current year separate limitation loss
 * allocations ... to last year's year-end balances" and "Net any offsetting
 * separate limitation loss accounts" (irs-1118-schj-inst-2025::sec::part-ii::b02).
 * Two accounts offset when "a separate limitation loss in one category
 * offsets income in a second category and the second category has a separate
 * limitation loss account balance that has not been recaptured with respect
 * to the first category"; the smaller of the two is taken off both
 * (::line-2::b02; Regulations section 1.904(g)-3(d)(1)).
 */
export function nettedBalances(prior: Grid, current: Grid): Grid {
  const added = (row: Column, column: Column) =>
    cellOf(prior, row, column) + cellOf(current, row, column);
  return withoutZeros(
    offDiagonal().map(([row, column]) => [
      row,
      column,
      added(row, column) - Math.min(added(row, column), added(column, row)),
    ]),
  );
}

/*
 * Line 9. Income of the current year in a category with a balance "must be
 * recharacterized as income of the separate category(ies) to which the loss
 * was allocated", up to that balance reduced by any netting; with too little
 * income for every balance, "Current year income in separate category from
 * which losses were previously allocated x (Amount remaining to be
 * recharacterized as income of a given separate category / Amounts remaining
 * to be recharacterized as income of all separate categories)". The total is
 * negative in the row's own column, each share positive
 * (irs-1118-schj-inst-2025::sec::line-9::b01, ::b02). The income is the
 * category's line 8 amount (Example 3, ::b03).
 */
export function recharacterizedIncome(line8: Amounts, balances: Grid): Grid {
  const grid: Grid = {};
  for (const [from, income] of columnsAbove(line8)) {
    const owed = columnsAbove(balances[from] ?? {});
    const total = Math.min(income, sum(...owed.map(([, amount]) => amount)));
    if (total === 0) continue;
    grid[from] = { [from]: -total, ...sharesOf(total, owed) };
  }
  return grid;
}

/*
 * Part II steps 3 and 4: "Subtract the amounts recharacterized during the
 * current tax year" and enter each balance on the row of the category "from
 * which losses were previously allocated, under the appropriate column ... to
 * which the losses were previously allocated" (irs-1118-schj-inst-2025::sec::part-ii::b02).
 */
export function yearEndBalances(netted: Grid, line9: Grid): Grid {
  return withoutZeros(
    offDiagonal().map(([row, column]) => [
      row,
      column,
      cellOf(netted, row, column) - cellOf(line9, row, column),
    ]),
  );
}
