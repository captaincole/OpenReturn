/*
 * Schedule K (Form 1118): the arithmetic of one category's carryover
 * reconciliation. Pure functions; no facts, no engine. Every amount is in
 * whole dollars ("All amounts must be stated in U.S. dollars",
 * irs-1118-schk-inst-2025::sec::specific-instructions::b01).
 */

import { atLeast, roundDollars, sumOrBlank } from "../../money.js";

/*
 * The ten prior-year columns, earliest first. Column (i) is the 10th
 * preceding tax year and column (xii) the first (irs-1118-schk-face-2025::sec::face-page-1::b01,
 * ::face-page-2::b01). The carryover is used in this order: "Starting with
 * column (i), the amount to be entered on line 4 of a given column will be
 * the amount on line 3 of that column, but only to the extent that it does
 * not exceed" the excess limitation less the earlier columns' line 4
 * (irs-1118-schk-inst-2025::sec::line-4-2::b01), and the law applies an
 * excess "first to the earliest of the years to which it may be carried"
 * (irs-1118-inst-2025::sec::carryback-and-carryforward-of-excess-foreign::b01).
 */
export const PRIOR_YEAR_COLUMNS = [
  { column: "i", precedingYear: 10 },
  { column: "ii", precedingYear: 9 },
  { column: "iii", precedingYear: 8 },
  { column: "iv", precedingYear: 7 },
  { column: "v", precedingYear: 6 },
  { column: "vi", precedingYear: 5 },
  { column: "ix", precedingYear: 4 },
  { column: "x", precedingYear: 3 },
  { column: "xi", precedingYear: 2 },
  { column: "xii", precedingYear: 1 },
] as const;

/* Column (i): the 10th preceding tax year, whose carryover not used now expires (irs-1118-schk-inst-2025::sec::line-5::b01). */
export const EXPIRING_COLUMN = "i";
/* Column (xii): the first preceding tax year, the only column of line 2a (::line-2a::b01). */
export const FIRST_PRECEDING_COLUMN = "xii";
/* Column (xiii): the current tax year, the only column of lines 6 and 7 (::line-6::b01, ::line-7::b01). */
export const CURRENT_YEAR_COLUMN = "xiii";

/*
 * The three total columns, in the order they are figured: "(vii) Subtotal
 * (add columns (i) through (vi))", "(viii) Subtotal from page 1 (enter the
 * amounts from column (vii) on page 1)" and "(xiv) Totals (add columns (viii)
 * through (xiii))" (irs-1118-schk-face-2025::sec::face-page-1::b01, ::face-page-2::b01).
 */
export const TOTAL_COLUMNS: ReadonlyArray<{ column: string; adds: readonly string[] }> = [
  { column: "vii", adds: ["i", "ii", "iii", "iv", "v", "vi"] },
  { column: "viii", adds: ["vii"] },
  { column: "xiv", adds: ["viii", "ix", "x", "xi", "xii", "xiii"] },
];

/* Lines 2c to 2g: five printed lines for other adjustments; more go on an attached page. */
export const OTHER_ADJUSTMENT_LINES = ["2c", "2d", "2e", "2f", "2g"] as const;

/* One line of the schedule, keyed by column ("i" to "xiv"). */
export type ColumnAmounts = Record<string, number | undefined>;
/* An amount by preceding tax year (1 to 10). */
export type ByPrecedingYear = ReadonlyMap<number, number>;

export interface CarryoverInputs {
  priorCarryovers: ByPrecedingYear;
  carrybackAdjustment?: number;
  redeterminations: ByPrecedingYear;
  otherAdjustments: readonly ByPrecedingYear[];
  /* Form 1118, Schedule B, Part II, lines 1a through 4 combined (DECISION 1118-schedule-k-2). */
  currentYearTaxes: number;
  /* Form 1118, Schedule B, Part II, line 13 (DECISION 1118-schedule-k-1). */
  creditLimitation: number;
  priorYearExcessLimitation?: number;
}

export interface Reconciliation {
  /* Line "1", "2a" to "2g", "3" to "8": each line by column, totals included. */
  lines: Record<string, ColumnAmounts>;
  /* The first prior-year column whose line 3 is below 0, if any. */
  negativeColumn?: string;
}

/* A line's amount in each prior-year column, read by preceding year. */
function byColumn(amounts: ByPrecedingYear): ColumnAmounts {
  const row: ColumnAmounts = {};
  for (const { column, precedingYear } of PRIOR_YEAR_COLUMNS) {
    row[column] = roundDollars(amounts.get(precedingYear));
  }
  return row;
}

/* A line with its three total columns added (the one rule for every line's totals). */
export function withTotals(row: ColumnAmounts): ColumnAmounts {
  const out: ColumnAmounts = { ...row };
  for (const { column, adds } of TOTAL_COLUMNS) {
    out[column] = sumOrBlank(...adds.map((each) => out[each]));
  }
  return out;
}

/* An amount entered "as a negative number", or blank when nothing is entered. */
const asNegative = (amount: number): number | undefined => (amount > 0 ? -amount : undefined);

/*
 * Line 4 by column: the carryover used this year, earliest column first, up
 * to the excess limitation. "The line 4, column (xiv) total cannot exceed the
 * amount of the current year excess limitation" (irs-1118-schk-inst-2025::sec::line-4-2::b02).
 * A column with no carryover, or one reached after the limitation is used up, is blank.
 */
export function carryoverUsed(line3: ColumnAmounts, excessLimitation: number): ColumnAmounts {
  const row: ColumnAmounts = {};
  let remaining = excessLimitation;
  for (const { column } of PRIOR_YEAR_COLUMNS) {
    const used = Math.min(atLeast(0, line3[column]), remaining);
    remaining -= used;
    row[column] = asNegative(used);
  }
  return row;
}

/* Line 3 of each column: "Combine lines 1 and 2" (irs-1118-schk-inst-2025::sec::line-3::b01). */
function adjustedCarryover(lines: Record<string, ColumnAmounts>): ColumnAmounts {
  const row: ColumnAmounts = {};
  const parts = ["1", "2a", "2b", ...OTHER_ADJUSTMENT_LINES];
  for (const { column } of PRIOR_YEAR_COLUMNS) {
    row[column] = sumOrBlank(...parts.map((line) => lines[line][column]));
  }
  return row;
}

export function reconcile(inputs: CarryoverInputs): Reconciliation {
  const lines: Record<string, ColumnAmounts> = {
    "1": byColumn(inputs.priorCarryovers),
    // Line 2a: column (xii) only (irs-1118-schk-inst-2025::sec::line-2a::b01).
    "2a": { [FIRST_PRECEDING_COLUMN]: roundDollars(inputs.carrybackAdjustment) },
    "2b": byColumn(inputs.redeterminations),
  };
  OTHER_ADJUSTMENT_LINES.forEach((line, index) => {
    const amounts = inputs.otherAdjustments[index];
    lines[line] = amounts === undefined ? {} : byColumn(amounts);
  });
  const line3 = adjustedCarryover(lines);
  const negativeColumn = PRIOR_YEAR_COLUMNS.find(({ column }) => (line3[column] ?? 0) < 0)?.column;
  // Excess limitation: line 11 (here 13) "exceeds its current year foreign taxes available for credit"; excess foreign taxes the reverse (::who-must-file::b01).
  const excessLimitation = atLeast(0, inputs.creditLimitation - inputs.currentYearTaxes);
  const excessTaxes = atLeast(0, inputs.currentYearTaxes - inputs.creditLimitation);
  const line4 = carryoverUsed(line3, excessLimitation);
  /*
   * DECISION (2026-11-29, by the author, 1118-schedule-k-3): line 5 is
   * entered as a negative number. Text A: "For the 10th preceding tax year
   * (column (i)), combine lines 3 and 4 and enter the result on line 5,
   * column (i)" (irs-1118-schk-inst-2025::sec::line-5::b01), a positive
   * result. Text B: the face, line 5 "(enter as a negative number)" and line
   * 8 "Combine lines 3 through 7" (irs-1118-schk-face-2025::sec::face-page-1::b02).
   * The form's arithmetic wins, as on Schedule B (Form 1116), decision
   * 1116-schedule-b-1: only a negative line 5 leaves column (i) at 0 on line 8.
   */
  const expired = atLeast(0, line3[EXPIRING_COLUMN]) + (line4[EXPIRING_COLUMN] ?? 0);
  // Line 6, column (xiii): the amount by which lines 1 through 4 exceed the limitation (::line-6::b01).
  const generated = excessTaxes > 0 ? excessTaxes : undefined;
  // Line 7: the part of line 6 carried back, up to the first preceding year's unused excess limitation (::line-7::b01).
  const carriedBack = Math.min(excessTaxes, atLeast(0, inputs.priorYearExcessLimitation));
  const reconciled: Record<string, ColumnAmounts> = {
    ...lines,
    "3": line3,
    "4": line4,
    "5": { [EXPIRING_COLUMN]: asNegative(expired) },
    "6": { [CURRENT_YEAR_COLUMN]: generated },
    "7": { [CURRENT_YEAR_COLUMN]: asNegative(carriedBack) },
  };
  // Line 8: "Combine lines 3 through 7", column by column.
  const line8: ColumnAmounts = {};
  for (const column of [...PRIOR_YEAR_COLUMNS.map((each) => each.column), CURRENT_YEAR_COLUMN]) {
    line8[column] = sumOrBlank(
      ...["3", "4", "5", "6", "7"].map((line) => reconciled[line][column]),
    );
  }
  reconciled["8"] = line8;
  const withAllTotals: Record<string, ColumnAmounts> = {};
  for (const [line, row] of Object.entries(reconciled)) withAllTotals[line] = withTotals(row);
  return { lines: withAllTotals, negativeColumn };
}
