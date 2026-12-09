/*
 * Schedule E-1, pure: the taxes paid, accrued or deemed paid on the
 * corporation's E&P, by column, in U.S. dollars
 * (irs-5471-inst-2025::sec::schedule-e-1::b01). The engine figures lines 1c,
 * 3a, 4, 6, 8, 13, 15 and 16, and line 3b column (d); every other line is the
 * filer's stated amount. A column the form shades on a line has no box.
 */

import {
  PTEP_GROUP_CODES,
  type ScheduleE1Amounts,
  type ScheduleE1Column,
  type ScheduleE1Statement,
} from "../../facts/index.js";
import type { Unsupported } from "../../types.js";
import { combine, opposite, statedAmount, type Cell } from "./cells.js";

export const INCOME_GROUPS: readonly ScheduleE1Column[] = ["subpart_f", "tested", "residual"];
const SUSPENDED_AND_PTEP: readonly ScheduleE1Column[] = ["suspended", ...PTEP_GROUP_CODES];
const EVERY_COLUMN: readonly ScheduleE1Column[] = [...INCOME_GROUPS, ...SUSPENDED_AND_PTEP];

/*
 * The boxes of each line (form face, pages 2 and 3). Lines 1a and 16 print
 * "-0-" in columns (a) to (c); line 14 is reserved.
 */
export const E1_LINE_COLUMNS = {
  line1a: SUSPENDED_AND_PTEP,
  line1b: SUSPENDED_AND_PTEP,
  line1c: SUSPENDED_AND_PTEP,
  line2: SUSPENDED_AND_PTEP,
  line3a: EVERY_COLUMN,
  line3b: EVERY_COLUMN,
  line4: EVERY_COLUMN,
  line5: EVERY_COLUMN,
  line6: PTEP_GROUP_CODES,
  line7: EVERY_COLUMN,
  line8: EVERY_COLUMN,
  line9: ["subpart_f", "tested"],
  line10: SUSPENDED_AND_PTEP,
  line11: EVERY_COLUMN,
  line12: EVERY_COLUMN,
  line13: INCOME_GROUPS,
  line15: INCOME_GROUPS,
  line16: SUSPENDED_AND_PTEP,
} as const satisfies Record<string, readonly ScheduleE1Column[]>;

export type E1Line = keyof typeof E1_LINE_COLUMNS;

export type E1Row = Partial<Record<ScheduleE1Column, Cell>>;

export type E1Table = Record<E1Line, E1Row>;

export const E1_LINES = Object.keys(E1_LINE_COLUMNS) as E1Line[];

/* What the rows of Parts I and III put on Schedule E-1. */
export interface E1FromRows {
  /* Line 3a: the unsuspended taxes, positive in their column and negative in column (d). */
  unsuspended: E1Row;
  /* Line 4: the other Section 1 taxes, by column. */
  directTaxes: E1Row;
  /* Line 6: Section 2 column (i), by PTEP group. */
  deemedPaid: E1Row;
  /* Line 3b column (d): Part III column (g) in U.S. dollars. */
  suspendedThisYear: Cell;
}

/* A stated line, read only in the boxes the line has; non-PTEP income-group columns outside GEN/PAS/901j become a gap. */
function statedLine(
  line: E1Line,
  amounts: ScheduleE1Amounts | undefined,
  incomeGroupGap?: Unsupported,
): E1Row {
  const row: E1Row = {};
  for (const column of E1_LINE_COLUMNS[line]) {
    const value = statedAmount(amounts?.[column]);
    row[column] =
      incomeGroupGap !== undefined &&
      INCOME_GROUPS.includes(column) &&
      typeof value === "number" &&
      value !== 0
        ? incomeGroupGap
        : value;
  }
  return row;
}

/* Each box of `line`, combining the same column of the given lines. */
function combinedLine(line: E1Line, rows: readonly E1Row[]): E1Row {
  const row: E1Row = {};
  for (const column of E1_LINE_COLUMNS[line]) {
    row[column] = combine(...rows.map((each) => each[column]));
  }
  return row;
}

/* A row added into a column: one cell per entry. */
export function addTo(row: E1Row, column: ScheduleE1Column, cell: Cell): void {
  row[column] = combine(row[column], cell);
}

/*
 * The whole table. Line 1c combines 1a and 1b; line 8 lines 1c through 7;
 * line 13 lines 8 through 12 in columns (a) to (c); line 15 enters "negative
 * amounts ... sufficient to reduce line 16, columns (a), (b), and (c), to
 * zero" (::line-15-2::b01), so it is line 13 with the opposite sign; line 16
 * combines lines 8 through 12 in the other columns (form face).
 */
export function earningsTable(
  statement: ScheduleE1Statement,
  fromRows: E1FromRows,
  incomeGroupGap?: Unsupported,
): E1Table {
  const line1a = statedLine("line1a", statement.beginningBalance, incomeGroupGap);
  const line1b = statedLine("line1b", statement.beginningAdjustments, incomeGroupGap);
  const line1c = combinedLine("line1c", [line1a, line1b]);
  const line2 = statedLine("line2", statement.redetermination, incomeGroupGap);
  const line3a = combinedLine("line3a", [fromRows.unsuspended]);
  const line3b = statedLine("line3b", statement.suspendedUnderAntiSplitter, incomeGroupGap);
  line3b.suspended = fromRows.suspendedThisYear;
  const line4 = combinedLine("line4", [fromRows.directTaxes]);
  const line5 = statedLine("line5", statement.nonrecognitionCarryover, incomeGroupGap);
  const line6 = combinedLine("line6", [fromRows.deemedPaid]);
  const line7 = statedLine("line7", statement.otherAdjustments, incomeGroupGap);
  const line8 = combinedLine("line8", [line1c, line2, line3a, line3b, line4, line5, line6, line7]);
  const line9 = statedLine("line9", statement.deemedPaidInclusions, incomeGroupGap);
  const line10 = statedLine("line10", statement.deemedPaidDistributions, incomeGroupGap);
  const line11 = statedLine("line11", statement.reclassified, incomeGroupGap);
  const line12 = statedLine("line12", statement.other, incomeGroupGap);
  const throughLine12 = [line8, line9, line10, line11, line12];
  const line13 = combinedLine("line13", throughLine12);
  const line15: E1Row = {};
  for (const column of INCOME_GROUPS) line15[column] = opposite(line13[column]);
  const line16 = combinedLine("line16", throughLine12);
  return {
    ...{ line1a, line1b, line1c, line2, line3a, line3b, line4, line5, line6, line7, line8 },
    ...{ line9, line10, line11, line12, line13, line15, line16 },
  };
}

/* The TOTAL schedule's table: each box combines the same box of every category's table. */
export function totalTable(tables: readonly E1Table[]): E1Table {
  const out = {} as E1Table;
  for (const line of E1_LINES)
    out[line] = combinedLine(
      line,
      tables.map((table) => table[line]),
    );
  return out;
}
