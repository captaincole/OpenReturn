/*
 * The four tables of Form 7220 (Parts II to V): rows of one classification
 * each, then a line for the totals of the attached Parts and a line of totals
 * for all items (irs-7220-face-2025::sec::face-part-ii::b01 to
 * ::face-part-v::b01). A row's cells are keyed
 * `<page>.<part>.row<n>_col_<column>` and a total's
 * `<page>.<part>.line<n>_col_<column>`, as in the catalog.
 */

import { isUnsupported } from "../../lineAmount.js";
import { sumOrBlank } from "../../money.js";
import type { CellValue, Cells } from "../3468/cells.js";

/* One printed row: its cells by column letter ("d", "g_iii"). */
export type TableRow = Record<string, CellValue>;

export interface TableLayout {
  /* The catalog prefix: "1.part2". */
  prefix: string;
  /* The rows one page holds. */
  rows: number;
  /* "If applicable, enter any total from any attached Parts ..." */
  attachedLine: number;
  /* "Totals for all items". */
  totalLine: number;
  /* The columns both total lines add. */
  totals: readonly string[];
}

/* The pages a table of `count` rows needs: one, and one more for each further page of rows. */
export function pagesFor(count: number, layout: TableLayout): number {
  let pages = 1;
  while (count > pages * layout.rows) pages += 1;
  return pages;
}

/* One column's total: blank where no row has an amount (the printed-zero rule), a row's gap where one has a gap. */
export function columnTotal(rows: readonly TableRow[], column: string): CellValue {
  const values = rows.map((row) => row[column]);
  return values.find(isUnsupported) ?? sumOrBlank(...values);
}

function columnTotals(rows: readonly TableRow[], layout: TableLayout): TableRow {
  return Object.fromEntries(layout.totals.map((column) => [column, columnTotal(rows, column)]));
}

/* One line of cells: `line<n>_col_<column>`. */
function lineCells(layout: TableLayout, line: number, values: TableRow): Cells {
  const cells: Cells = {};
  for (const [column, value] of Object.entries(values)) {
    if (value !== undefined) cells[`${layout.prefix}.line${line}_col_${column}`] = value;
  }
  return cells;
}

/* The rows of one page, numbered from 1. */
function rowCells(layout: TableLayout, rows: readonly TableRow[]): Cells {
  const cells: Cells = {};
  rows.forEach((row, index) => {
    for (const [column, value] of Object.entries(row)) {
      if (value !== undefined) cells[`${layout.prefix}.row${index + 1}_col_${column}`] = value;
    }
  });
  return cells;
}

/*
 * The table as page `page` of the facility prints it (0 is the facility's own
 * form; DECISION 7220-1 in copies.ts). The facility's own form holds the first
 * rows; its attached line is the total of every later page, and its total line
 * adds both. A later page holds its own rows, and its total line is their total.
 */
export function tableCells(layout: TableLayout, rows: readonly TableRow[], page: number): Cells {
  const first = page * layout.rows;
  const onPage = rows.slice(first, first + layout.rows);
  const pageTotals = columnTotals(onPage, layout);
  if (page > 0)
    return { ...rowCells(layout, onPage), ...lineCells(layout, layout.totalLine, pageTotals) };
  const attached = rows.slice(layout.rows);
  const attachedTotals = attached.length > 0 ? columnTotals(attached, layout) : {};
  const allTotals = Object.fromEntries(
    layout.totals.map((column) => [column, columnTotal([pageTotals, attachedTotals], column)]),
  );
  return {
    ...rowCells(layout, onPage),
    ...lineCells(layout, layout.attachedLine, attachedTotals),
    ...lineCells(layout, layout.totalLine, allTotals),
  };
}
