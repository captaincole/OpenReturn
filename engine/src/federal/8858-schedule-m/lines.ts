/*
 * The lines of Schedule M (Form 8858) as data, and the one function that
 * figures a column: each stated amount translated into U.S. dollars, then the
 * two totals the form defines (irs-8858-schm-face-2025::sec::face-page-1::b03,
 * b04).
 */

import type { ScheduleMColumn, ScheduleMColumnAmounts } from "../../facts/index.js";
import type { UnitsPerDollar } from "../../money.js";
import { sumOrBlank } from "../../money.js";
import { translated } from "../8858/translation.js";

export type AmountField = keyof ScheduleMColumnAmounts;

/* A line the filer states: its number on the form and its field of the answer. */
export interface StatedLine {
  line: number;
  field: AmountField;
}

/* Lines 1 to 9, the amounts the entity received; line 10 adds them ("Add lines 1 through 9"). */
export const RECEIVED_LINES: ReadonlyArray<StatedLine> = [
  { line: 1, field: "salesOfInventory" },
  { line: 2, field: "salesOfPropertyRights" },
  { line: 3, field: "compensationReceived" },
  { line: 4, field: "commissionsReceived" },
  { line: 5, field: "rentsRoyaltiesLicenseFeesReceived" },
  { line: 6, field: "dividendsReceived" },
  { line: 7, field: "interestReceived" },
  { line: 8, field: "loanGuaranteeFeesReceived" },
  { line: 9, field: "otherReceived" },
];
export const RECEIVED_TOTAL_LINE = 10;

/* Lines 11 to 18, the amounts the entity paid; line 19 adds them ("Add lines 11 through 18"). */
export const PAID_LINES: ReadonlyArray<StatedLine> = [
  { line: 11, field: "purchasesOfInventory" },
  { line: 12, field: "purchasesOfTangibleProperty" },
  { line: 13, field: "purchasesOfPropertyRights" },
  { line: 14, field: "compensationPaid" },
  { line: 15, field: "commissionsPaid" },
  { line: 16, field: "rentsRoyaltiesLicenseFeesPaid" },
  { line: 17, field: "interestPaid" },
  { line: 18, field: "loanGuaranteeFeesPaid" },
];
export const PAID_TOTAL_LINE = 19;

/* Lines 20 and 21, the largest balances of the year (irs-8858-inst-2025::sec::lines-20-and-21::b01): no total. */
export const BALANCE_LINES: ReadonlyArray<StatedLine> = [
  { line: 20, field: "largestAmountBorrowed" },
  { line: 21, field: "largestAmountLoaned" },
];

export const STATED_LINES: ReadonlyArray<StatedLine> = [
  ...RECEIVED_LINES,
  ...PAID_LINES,
  ...BALANCE_LINES,
];

/* Every line of the form, 1 to 21, in form order. */
export const FORM_LINES: ReadonlyArray<number> = Array.from(
  { length: 21 },
  (_, index) => index + 1,
);

export const COLUMNS: ReadonlyArray<ScheduleMColumn> = ["b", "c", "d", "e", "f"];

/* One column's printed lines, by line number; undefined is a blank line. */
export type ColumnLines = Readonly<Record<number, number | undefined>>;

/*
 * One column. Each stated amount is translated on its own, to the nearest
 * dollar: "All amounts must be stated in U.S. dollars translated from
 * functional currency" (irs-8858-schm-face-2025::sec::face-page-1::b02), "use
 * the average exchange rate for the FDE's or FB's tax year"
 * (irs-8858-inst-2025::sec::schedule-m-form::b01), dividing by the rate
 * (other-reporting-requirements::b02). Lines 10 and 19 add the translated
 * lines, by the form's arithmetic; blank when none of their lines has an amount.
 */
export function columnLines(amounts: ScheduleMColumnAmounts, rate: UnitsPerDollar): ColumnLines {
  const lines: Record<number, number | undefined> = {};
  for (const { line, field } of STATED_LINES) {
    const amount = amounts[field];
    lines[line] = amount === undefined ? undefined : translated(amount, rate);
  }
  lines[RECEIVED_TOTAL_LINE] = sumOrBlank(...RECEIVED_LINES.map(({ line }) => lines[line]));
  lines[PAID_TOTAL_LINE] = sumOrBlank(...PAID_LINES.map(({ line }) => lines[line]));
  return lines;
}
