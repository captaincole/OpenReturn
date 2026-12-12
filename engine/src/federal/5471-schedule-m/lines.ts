/*
 * Schedule M (Form 5471)'s own arithmetic, pure. Each row of the form is one
 * entry of the fact, each column one group of related persons. Every amount is
 * translated to U.S. dollars at one average rate and rounded to whole dollars
 * (AGENTS.md, whole-dollar rounding); lines 15 and 30 add the rounded lines,
 * so each total is the sum of what the form prints.
 */

import type {
  ForeignCorporationFilerCategory,
  ForeignCorporationTransactionAmounts,
  ForeignCorporationTransactionsFactValue,
} from "../../facts/index.js";
import { dollarsFromForeign, roundDollars, sumOrBlank, type UnitsPerDollar } from "../../money.js";

/*
 * "Every U.S. person described in Category 4 must file Schedule M"
 * (irs-5471-inst-2025::sec::schedule-m::b01); the chart "Filing Requirements
 * for Categories of Filers" checks Separate Schedule M for Category 4 only
 * (::schedule-a::b01, page 8).
 */
export const SCHEDULE_M_CATEGORIES: readonly ForeignCorporationFilerCategory[] = ["4"];

export type ScheduleMColumn = "b" | "c" | "d" | "e" | "f";

/* The columns in form order, and the fact's answer for each (facts/kinds/foreignCorporationTransactions.ts). */
export const SCHEDULE_M_COLUMNS: ReadonlyArray<{
  column: ScheduleMColumn;
  amount: keyof ForeignCorporationTransactionAmounts;
}> = [
  { column: "b", amount: "filer" },
  { column: "c", amount: "filerDomesticEntities" },
  { column: "d", amount: "filerForeignEntities" },
  { column: "e", amount: "otherUsShareholders" },
  { column: "f", amount: "controllingCorporationShareholders" },
];

type Entry = Exclude<keyof ForeignCorporationTransactionsFactValue, "includesOwnedEntities">;

/* The lines the filer states, in form order (irs-5471-schm-face-2025::sec::face-page-1::b02, face-page-2::b01). */
export const SCHEDULE_M_ROWS: ReadonlyArray<{ line: number; entry: Entry }> = [
  { line: 1, entry: "salesOfInventory" },
  { line: 2, entry: "salesOfTangibleProperty" },
  { line: 3, entry: "salesOfPropertyRights" },
  { line: 4, entry: "platformContributionsReceived" },
  { line: 5, entry: "costSharingReceived" },
  { line: 6, entry: "servicesCompensationReceived" },
  { line: 7, entry: "commissionsReceived" },
  { line: 8, entry: "rentsAndRoyaltiesReceived" },
  { line: 9, entry: "hybridDividendsReceived" },
  { line: 10, entry: "dividendsReceived" },
  { line: 11, entry: "interestReceived" },
  { line: 12, entry: "insurancePremiumsReceived" },
  { line: 13, entry: "loanGuaranteeFeesReceived" },
  { line: 14, entry: "otherAmountsReceived" },
  { line: 16, entry: "purchasesOfInventory" },
  { line: 17, entry: "purchasesOfTangibleProperty" },
  { line: 18, entry: "purchasesOfPropertyRights" },
  { line: 19, entry: "platformContributionsPaid" },
  { line: 20, entry: "costSharingPaid" },
  { line: 21, entry: "servicesCompensationPaid" },
  { line: 22, entry: "commissionsPaid" },
  { line: 23, entry: "rentsAndRoyaltiesPaid" },
  { line: 24, entry: "hybridDividendsPaid" },
  { line: 25, entry: "dividendsPaid" },
  { line: 26, entry: "interestPaid" },
  { line: 27, entry: "insurancePremiumsPaid" },
  { line: 28, entry: "loanGuaranteeFeesPaid" },
  { line: 29, entry: "otherAmountsPaid" },
  { line: 31, entry: "accountsPayable" },
  { line: 32, entry: "amountsBorrowed" },
  { line: 33, entry: "accountsReceivable" },
  { line: 34, entry: "amountsLoaned" },
];

/* Line 15: "Add lines 1 through 14"; line 30: "Add lines 16 through 29" (form face). */
export const RECEIPTS_TOTAL_LINE = 15;
export const PAYMENTS_TOTAL_LINE = 30;
const FIRST_RECEIPT_LINE = 1;
const LAST_RECEIPT_LINE = 14;
const FIRST_PAYMENT_LINE = 16;
const LAST_PAYMENT_LINE = 29;

/* One printed line: whole dollars by column; a column with no amount is absent. */
export type ScheduleMLine = Partial<Record<ScheduleMColumn, number>>;

/* Every printed line of the schedule, by line number (1 to 34). */
export type ScheduleMLines = Record<number, ScheduleMLine>;

/*
 * The functional currency amount of one row and column. Lines 14 and 29 add
 * the rows of their attached statement, with the cents, before translating:
 * the statement's "totals" line "ties into the amounts reported in each column"
 * (irs-5471-inst-2025::sec::lines-14-and-29::b01).
 */
function functionalAmount(
  value: ForeignCorporationTransactionsFactValue,
  entry: Entry,
  amount: keyof ForeignCorporationTransactionAmounts,
): number | undefined {
  if (entry === "otherAmountsReceived" || entry === "otherAmountsPaid") {
    const rows = value[entry] ?? [];
    return sumOrBlank(...rows.map((row) => row.amounts[amount]));
  }
  return value[entry]?.[amount];
}

/*
 * One amount in whole U.S. dollars: "All amounts must be stated in U.S.
 * dollars translated from functional currency at the average exchange rate"
 * (irs-5471-schm-face-2025::sec::face-page-1::b01), by the divide-by
 * convention (irs-5471-inst-2025::sec::other-reporting-requirements::b01).
 * No rate: the functional currency is the U.S. dollar.
 */
export function inDollars(
  amount: number | undefined,
  rate: UnitsPerDollar | undefined,
): number | undefined {
  if (amount === undefined) return undefined;
  return roundDollars(rate === undefined ? amount : dollarsFromForeign(amount, rate));
}

/* The total of a range of printed lines, column by column. */
function totalOf(lines: ScheduleMLines, first: number, last: number): ScheduleMLine {
  const total: ScheduleMLine = {};
  for (const { column } of SCHEDULE_M_COLUMNS) {
    const parts = Object.entries(lines)
      .filter(([line]) => Number(line) >= first && Number(line) <= last)
      .map(([, printed]) => printed[column]);
    const columnTotal = sumOrBlank(...parts);
    if (columnTotal !== undefined) total[column] = columnTotal;
  }
  return total;
}

const isEmpty = (line: ScheduleMLine) => Object.keys(line).length === 0;

/*
 * Every line of the schedule. "When a schedule is required but all amounts are
 * zero, the schedule should still be filed with one or more zero amounts"
 * (irs-5471-inst-2025::sec::who-must-file::b01): a schedule with no amount at
 * all prints 0 on line 15 and line 30 of column (b), the filer's column.
 */
export function scheduleMLines(
  value: ForeignCorporationTransactionsFactValue,
  rate: UnitsPerDollar | undefined,
): ScheduleMLines {
  const lines: ScheduleMLines = {};
  for (const { line, entry } of SCHEDULE_M_ROWS) {
    const printed: ScheduleMLine = {};
    for (const { column, amount } of SCHEDULE_M_COLUMNS) {
      const dollars = inDollars(functionalAmount(value, entry, amount), rate);
      if (dollars !== undefined) printed[column] = dollars;
    }
    lines[line] = printed;
  }
  const noAmount = Object.values(lines).every(isEmpty);
  lines[RECEIPTS_TOTAL_LINE] = totalOf(lines, FIRST_RECEIPT_LINE, LAST_RECEIPT_LINE);
  lines[PAYMENTS_TOTAL_LINE] = totalOf(lines, FIRST_PAYMENT_LINE, LAST_PAYMENT_LINE);
  if (noAmount) {
    lines[RECEIPTS_TOTAL_LINE] = { b: 0 };
    lines[PAYMENTS_TOTAL_LINE] = { b: 0 };
  }
  return lines;
}
