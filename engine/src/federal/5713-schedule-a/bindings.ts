/*
 * Schedule A (Form 5713), International Boycott Factor, for an individual:
 * one copy per boycott. The lines are figured in the resolver (schedules.ts,
 * lines.ts); the bindings print the copy being filled.
 * MANUAL EDIT: hand-written.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { scheduleACopyOf } from "./factor.js";
import type { Form5713ScheduleAFilingInfo as Info } from "./filingInfo.js";
import { SCHEDULE_ROWS, factorText, type ScheduleARow } from "./lines.js";
import type { ScheduleACopy } from "./schedules.js";
import type { Form5713ScheduleA } from "./types.js";

type Bindings = Partial<{ [K in keyof Form5713ScheduleA]: BindingFn<Form5713ScheduleA, Info, K> }>;
type Rule = (form: FormAccessor<unknown>, info: Info) => unknown;

/* The rows a through o (irs-5713-scha-form-2025::sec::face-page-1::b01). */
const ROW_LETTERS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o"];

const OVERFLOW = (count: number) =>
  `The schedule has ${count} operations and the table prints ${SCHEDULE_ROWS} rows (a to o); the engine writes no continuation sheet, so rows from o on do not print. The totals and lines 1 to 3 include every operation.`;

/* A line of the copy: the form-wide gap, else the copy's own value; blank while it waits. */
function ofCopy(read: (copy: ScheduleACopy) => unknown): Rule {
  return (_, info) => {
    if (info.form5713ScheduleAGap !== undefined) return unsupported(info.form5713ScheduleAGap);
    const copy = scheduleACopyOf(info);
    return copy === undefined ? undefined : read(copy);
  };
}

/* One cell of a row; the last row is a gap when more operations than rows exist. */
function rowCell(index: number, read: (row: ScheduleARow) => unknown): Rule {
  return ofCopy((copy) => {
    if (index === SCHEDULE_ROWS - 1 && copy.rows.length > SCHEDULE_ROWS) {
      return unsupported(OVERFLOW(copy.rows.length));
    }
    const row = copy.rows[index];
    return row === undefined ? undefined : read(row);
  });
}

/*
 * Columns (1) to (4), one operation on one line
 * (irs-5713-scha-form-2025::sec::columns-1-through-4::b01, b02).
 */
function rowBindings(): Record<string, Rule> {
  const out: Record<string, Rule> = {};
  ROW_LETTERS.forEach((letter, index) => {
    out[`0.line.${letter}_col_1`] = rowCell(index, (row) => row.country);
    out[`0.line.${letter}_col_2`] = rowCell(index, (row) => row.purchases);
    out[`0.line.${letter}_col_3`] = rowCell(index, (row) => row.sales);
    out[`0.line.${letter}_col_4`] = rowCell(index, (row) => row.payroll);
  });
  return out;
}

/*
 * "Name of country being boycotted (check one): Israel / Other (identify)";
 * "If you are involved in more than one boycott, use a separate Schedule A for
 * each boycott" (irs-5713-scha-form-2025::sec::face-page-1::b01).
 */
const headerBindings: Record<string, Rule> = {
  "0.header.name": (_, info) => namesOnReturn(info),
  "0.header.identifying_number": (_, info) =>
    info.taxpayerSSN === undefined ? undefined : SSN.format(info.taxpayerSSN),
  "0.header.country_israel": ofCopy((copy) => copy.israel),
  "0.header.country_other": ofCopy((copy) => !copy.israel),
  "0.header.country_other_name": ofCopy((copy) =>
    copy.israel ? undefined : copy.boycottedCountry,
  ),
};

/* Line 3 prints its factor; a gap is the reason its amounts cannot be divided. */
const line3: Rule = ofCopy((copy) =>
  typeof copy.lines.line3 === "string"
    ? unsupported(copy.lines.line3)
    : factorText(copy.lines.line3),
);

/* The Total row and lines 1 to 3 (irs-5713-scha-form-2025::sec::line-1::b01, line-2::b01, face-page-1::b02). */
const lineBindings: Record<string, Rule> = {
  "0.line.total_col_2": ofCopy((copy) => copy.lines.totals.purchases),
  "0.line.total_col_3": ofCopy((copy) => copy.lines.totals.sales),
  "0.line.total_col_4": ofCopy((copy) => copy.lines.totals.payroll),
  "0.line.1_numerator_boycott_factor": ofCopy((copy) => copy.lines.line1),
  "0.line.2a_total_purchases_non_us": ofCopy((copy) => copy.lines.line2a),
  "0.line.2b_total_sales_non_us": ofCopy((copy) => copy.lines.line2b),
  "0.line.2c_total_payroll_non_us": ofCopy((copy) => copy.lines.line2c),
  "0.line.2d_total_lines_2a_2b_2c": ofCopy((copy) => copy.lines.line2d),
  "0.line.3_international_boycott_factor": line3,
};

export function register(): void {
  defineForm<Form5713ScheduleA, Info>("form-5713-schedule-a", {
    bindings: { ...headerBindings, ...rowBindings(), ...lineBindings } as Bindings,
  });
}
