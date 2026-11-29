/*
 * The whole Schedule A from the CFCs' stated amounts, in row order: every row,
 * line 1 of page 1 (every CFC), line 1 of each continuation sheet (its own
 * rows) and the Form 8992 amounts column (l) multiplies. Pure: lines.ts holds
 * each rule.
 */

import type { CfcTestedItemValue } from "../../facts/index.js";
import { roundDollars, roundToPlaces, sum } from "../../money.js";
import {
  allocatedInclusion,
  ALLOCATION_RATIO_PLACES,
  allocationRatio,
  columnTotals,
  continuationSheetCount,
  form8992Amounts,
  roundedColumns,
  ROWS_PER_PAGE,
  statedColumns,
  type ColumnAmounts,
  type Form8992Amounts,
  type PrintedRow,
  type PrintedTotals,
} from "./lines.js";

export interface ScheduleAComputation {
  rows: PrintedRow[];
  /* Line 1 of page 1: "the totals from any continuation sheets" included (the face). */
  totals: PrintedTotals;
  /* Line 1 of each continuation sheet: sheet 1 is rows 11 to 20. */
  sheetTotals: PrintedTotals[];
  form8992: Form8992Amounts;
}

interface RowWork {
  stated: ColumnAmounts;
  printed: PrintedRow;
  unroundedAllocation?: number;
}

/* Line 1 of a set of rows: the money columns, the ratios added, the allocations rounded once. */
function totalsOf(rows: RowWork[], completesInclusion: boolean): PrintedTotals {
  const ratios = rows.flatMap((row) =>
    row.printed.allocationRatio === undefined ? [] : [row.printed.allocationRatio],
  );
  const allocations = rows.flatMap((row) =>
    row.unroundedAllocation === undefined ? [] : [row.unroundedAllocation],
  );
  return {
    amounts: columnTotals(
      rows.map((row) => row.stated),
      completesInclusion,
    ),
    allocationRatio:
      ratios.length > 0 ? roundToPlaces(sum(...ratios), ALLOCATION_RATIO_PLACES) : undefined,
    allocatedInclusion: allocations.length > 0 ? roundDollars(sum(...allocations)) : undefined,
  };
}

/* The rows of continuation sheet `sheet` (1-based): rows 10·sheet + 1 to 10·sheet + 10. */
function sheetRows<T>(rows: T[], sheet: number): T[] {
  return rows.slice(ROWS_PER_PAGE * sheet, ROWS_PER_PAGE * (sheet + 1));
}

export function computeScheduleA(values: CfcTestedItemValue[]): ScheduleAComputation {
  const stated = values.map(statedColumns);
  // Part I first: columns (g) through (l) wait on its line 3 (irs-8992-inst-2025::sec::part-i::b01).
  const form8992 = form8992Amounts(columnTotals(stated, true));
  const completesInclusion = form8992.partII !== undefined;
  const line1E = columnTotals(stated, false).e;
  const line5 = form8992.partII?.line5 ?? 0;
  const work: RowWork[] = stated.map((row) => {
    const amounts = roundedColumns(row, completesInclusion);
    const ratio = completesInclusion ? allocationRatio(amounts.e, line1E) : undefined;
    const unroundedAllocation = allocatedInclusion(line5, ratio);
    return {
      stated: row,
      printed: {
        amounts,
        allocationRatio: ratio,
        allocatedInclusion: roundDollars(unroundedAllocation),
      },
      unroundedAllocation,
    };
  });
  const sheets = continuationSheetCount(work.length);
  return {
    rows: work.map((row) => row.printed),
    totals: totalsOf(work, completesInclusion),
    sheetTotals: Array.from({ length: sheets }, (_, index) =>
      totalsOf(sheetRows(work, index + 1), completesInclusion),
    ),
    form8992,
  };
}
