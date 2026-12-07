/*
 * FTB 3831 Worksheet 1, on page 3 of the form: one row for each eligible
 * individual claimed (column (a) the name, (b) the hours worked in 2025, (c)
 * the chart's credit), and line 2, "Add the amounts in column (c). Enter the
 * smaller of the sum or $30,000 here and on form FTB 3831, Part I, line 1"
 * (the form). "Do not attach to form FTB 3831. Keep for your records": the
 * engine fills it for the preparer's record (QUESTIONS.md). Blank when
 * Question A stops the form or there is no business of the taxpayer's own.
 */

import type { BindingFn } from "../../../defineForm.js";
import { unsupported } from "../../../types.js";
import { homelessHiringLines } from "./creditUsed.js";
import type { Form3831FilingInfo } from "./filingInfo.js";
import { WORKSHEET_ROWS } from "./lines.js";
import type { WorksheetRow } from "./ownCredit.js";
import type { Form3831 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form3831]: BindingFn<Form3831, Form3831FilingInfo, K> }>;

const MORE_ROWS_THAN_THE_WORKSHEET = unsupported(
  "Worksheet 1 has 20 rows and the business claims more than 20 eligible individuals; the engine does not print a second sheet for the 20th and later rows. Line 2 and Part I line 1 add every row.",
);

/* One column of a row (1 to 20); row 1 carries an own-credit gap and row 20 carries overflow. */
const cell =
  <T>(rowNumber: number, pick: (row: WorksheetRow) => T) =>
  (_: unknown, info: Form3831FilingInfo) => {
    const own = homelessHiringLines(info)?.own;
    if (own?.gap !== undefined) return rowNumber === 1 ? own.gap : undefined;
    const rows = own?.rows ?? [];
    if (rowNumber === WORKSHEET_ROWS && rows.length > WORKSHEET_ROWS) {
      return MORE_ROWS_THAN_THE_WORKSHEET;
    }
    const row = rows[rowNumber - 1];
    return row === undefined ? undefined : pick(row);
  };

function rowBindings(rowNumber: number): Bindings {
  const key = (suffix: string) => `2.worksheet1.1_row${rowNumber}_${suffix}`;
  return {
    [key("eligible_individual_col_a")]: cell(rowNumber, (row) => row.individual),
    [key("hours_worked_col_b")]: cell(rowNumber, (row) => row.hours),
    [key("credit_amount_col_c")]: cell(rowNumber, (row) => row.credit),
  } as Bindings;
}

const ROW_NUMBERS = Array.from({ length: WORKSHEET_ROWS }, (_, index) => index + 1);

// Line 2: the same amount as Part I line 1 (ownCredit.ts).
const total: Bindings = {
  "2.worksheet1.2_total_hhtc": (_, info) => {
    const own = homelessHiringLines(info)?.own;
    return own?.gap ?? own?.line1;
  },
};

export const worksheet: Bindings = Object.assign({}, ...ROW_NUMBERS.map(rowBindings), total);
