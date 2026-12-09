/*
 * Page 4 of Form 8858: Schedule H (current earnings and profits or taxable
 * income) and Schedule J (income taxes paid or accrued). Schedule I is in
 * scheduleGBindings.ts. The figures are schedules.ts.
 */

import { unsupported } from "../../types.js";
import type { Form8858Copy } from "./copies.js";
import { figured, onCopy, type Bindings, type LineFn, type Value } from "./copyField.js";
import type { EarningsLines, TaxTotals } from "./lines.js";
import type { ScheduleJRow } from "./schedules.js";

/* Schedule H's figures, or its whole-schedule gap (e.g., non-USD DASTM). */
function scheduleHOf(copy: Form8858Copy) {
  const figures = copy.scheduleH;
  if (figures === undefined) return undefined;
  return "gap" in figures ? unsupported(figures.gap) : figures;
}

/* A line of Schedule H lines 1 to 6, in the functional currency (irs-8858-face-2025::sec::face-page-4::b01). */
const earningsLine = (line: keyof EarningsLines): LineFn =>
  onCopy((copy) => {
    const figures = scheduleHOf(copy);
    return figures === undefined || "reason" in figures ? figures : figures.lines[line];
  });

const scheduleHBindings: Bindings = {
  "3.sched_h.1_net_income_loss_foreign_books": earningsLine("line1"),
  "3.sched_h.2_total_net_additions": earningsLine("line2"),
  "3.sched_h.3_total_net_subtractions": earningsLine("line3"),
  "3.sched_h.4_current_earnings_and_profits": earningsLine("line4"),
  "3.sched_h.5_dastm_gain_loss": earningsLine("line5"),
  "3.sched_h.6_combine_lines_4_and_5": earningsLine("line6"),
  "3.sched_h.7_earnings_profits_us_dollars": onCopy((copy) => {
    const figures = scheduleHOf(copy);
    return figures === undefined || "reason" in figures ? figures : figured(figures.dollars);
  }),
  // "Report the exchange rate using the 'divide-by convention'" (irs-8858-inst-2025::sec::line-7::b01).
  "3.sched_h.8_exchange_rate_line_7": onCopy((copy) => {
    const figures = scheduleHOf(copy);
    if (figures === undefined || "reason" in figures) return figures;
    const rate = figures.rate;
    return typeof rate === "object" ? unsupported(rate.gap) : rate;
  }),
} as Bindings;

/* Schedule J's rows, or its gap. */
function scheduleJOf(copy: Form8858Copy) {
  const figures = copy.scheduleJ;
  if (figures === undefined) return undefined;
  return "gap" in figures ? unsupported(figures.gap) : figures;
}

const CATEGORY_COLUMNS = {
  f: "foreign_branch",
  g: "passive",
  h: "general",
  i: "other",
} as const;

type CategoryColumn = keyof typeof CATEGORY_COLUMNS;

/* One cell of a row: columns (a) to (e), and the row's amount in its category's column (f) to (i). */
function rowCell(row: ScheduleJRow, column: string): Value {
  if (column === "a") return row.country;
  if (column === "b") return row.foreignTaxYearEnd;
  if (column === "c") return row.amount;
  if (column === "d") return row.rate;
  if (column === "e") return row.dollars;
  return CATEGORY_COLUMNS[column as CategoryColumn] === row.category ? row.dollars : undefined;
}

const cell = (index: number, column: string): LineFn =>
  onCopy((copy) => {
    const figures = scheduleJOf(copy);
    if (figures === undefined || "reason" in figures) return figures;
    const row = figures.rows[index];
    return row === undefined ? undefined : rowCell(row, column);
  });

const TOTAL_OF: Record<string, keyof TaxTotals> = {
  e: "dollars",
  f: "foreignBranch",
  g: "passive",
  h: "general",
  i: "other",
};

const total = (column: string): LineFn =>
  onCopy((copy) => {
    const figures = scheduleJOf(copy);
    if (figures === undefined || "reason" in figures) return figures;
    return figures.totals[TOTAL_OF[column]];
  });

const COLUMNS = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
const ROWS = [1, 2, 3];

/*
 * Schedule J (irs-8858-inst-2025::sec::schedule-j-income-taxes-paid-or::b02):
 * column (a) the country code, (b) the foreign tax year (YYYY-MM-DD), (c) the
 * tax in the currency it is payable in, (d) the rate, (e) (c) divided by (d),
 * and "the amount by separate category of income in columns (f) through (i)".
 */
const scheduleJBindings = {
  ...Object.fromEntries(
    ROWS.flatMap((row) =>
      COLUMNS.map((column) => [`3.sched_j.row_${row}_col_${column}`, cell(row - 1, column)]),
    ),
  ),
  ...Object.fromEntries(
    Object.keys(TOTAL_OF).map((column) => [`3.sched_j.total_col_${column}`, total(column)]),
  ),
} as Bindings;

export const pageFourBindings: Bindings = { ...scheduleHBindings, ...scheduleJBindings };
