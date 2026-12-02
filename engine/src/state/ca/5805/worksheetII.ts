/*
 * Worksheet II, Regular Method to Figure Your Underpayment and Penalty
 * (ca-5805-inst-2025::sec::part-i-figure-your-underpayment-2::b01–b02,
 * part-ii-figure-the-penalty-complete-line-10-through-line-13-of-each-column-before-going-to-the-next-column::b01),
 * as pure arithmetic. The worksheet has no fields: its line 14 goes on Part
 * II line 13.
 *
 * "Your payments are applied to any underpayment balance on an earlier
 * installment. It does not matter if you designate a payment for a later
 * period" (part-ii-figure-the-penalty::b03). Each part of an underpayment owes
 * the rate of each rate period for the days from its due date to the day a
 * payment paid it, or to April 15, 2026. A payment on or before a due date
 * that no earlier underpayment takes counts toward that installment, as lines
 * 3 to 9 carry an overpayment to the next column.
 */

import { countedDay, type DayNumber } from "../../../federal/2210/dates.js";
import { daysInRatePeriod } from "../../../federal/2210/penaltyWorksheet.js";
import { roundDollars, sum } from "../../../money.js";
import {
  CA_DAYS_IN_YEAR,
  CA_DUE_DATES_2025,
  CA_PENALTY_END_2025,
  CA_RATE_PERIODS_2025,
} from "./dates.js";

/* A payment on the day it counts. `column` places a payment made after a due date in that column. */
export interface CaPayment {
  day: DayNumber;
  amount: number;
  column?: number;
}

/* One part of a column's underpayment and the day it was paid. */
export interface CaPaidPart {
  column: number;
  amount: number;
  paidDay: DayNumber;
}

export interface WorksheetIIResult {
  /* Line 1: the required installments. */
  installments: number[];
  /* Line 2: the payments counted in each column (estimated tax and withholding). */
  payments: number[];
  /* Line 8: each column's underpayment (0 when none). */
  underpayments: number[];
  parts: CaPaidPart[];
  /* Lines 11 and 13 of each column, in dollars and cents. */
  columnPenalties: number[];
  /* Line 14: the total, rounded once. */
  penalty: number;
}

interface OpenPart {
  column: number;
  remaining: number;
}

/* Pays the oldest open parts first; returns what is left of the payment. */
function payOldest(open: OpenPart[], payment: CaPayment, paid: CaPaidPart[]): number {
  let left = payment.amount;
  while (left > 0 && open.length > 0) {
    const oldest = open[0];
    const applied = Math.min(left, oldest.remaining);
    paid.push({ column: oldest.column, amount: applied, paidDay: payment.day });
    oldest.remaining -= applied;
    left -= applied;
    if (oldest.remaining <= 0) open.shift();
  }
  return left;
}

/* Lines 11 and 13 for one part: amount × days ÷ 365 × the rate of each period. */
export function caPartPenalty(part: CaPaidPart): number {
  const due = CA_DUE_DATES_2025[part.column];
  let start = CA_DUE_DATES_2025[0];
  let total = 0;
  for (const period of CA_RATE_PERIODS_2025) {
    const days = daysInRatePeriod(due, part.paidDay, start, period.last);
    total += ((part.amount * days) / CA_DAYS_IN_YEAR) * period.rate;
    start = period.last;
  }
  return total;
}

/* The column a payment counts in: the first due date on or after its counted day; undefined after January 15, 2026. */
export function caColumnOfPayment(payment: CaPayment): number | undefined {
  if (payment.column !== undefined) return payment.column;
  const day = countedDay(payment.day);
  const column = CA_DUE_DATES_2025.findIndex((due) => day <= due);
  return column === -1 ? undefined : column;
}

/*
 * The worksheet from the required installments (line 1) and every payment.
 * Payments after January 15, 2026 pay earlier parts only; what is left is
 * paid on `restPaidOn` (April 15, 2026 when the taxpayer states no day).
 */
export function worksheetII(
  installments: readonly number[],
  payments: readonly CaPayment[],
  restPaidOn: DayNumber = CA_PENALTY_END_2025,
): WorksheetIIResult {
  const sorted = [...payments].sort((first, second) => first.day - second.day);
  const byColumn = CA_DUE_DATES_2025.map((_, column) =>
    sorted.filter((payment) => caColumnOfPayment(payment) === column),
  );
  const open: OpenPart[] = [];
  const parts: CaPaidPart[] = [];
  const underpayments: number[] = [];
  let credit = 0;
  for (const [column, installment] of installments.entries()) {
    for (const payment of byColumn[column]) credit += payOldest(open, payment, parts);
    const underpaid = Math.max(0, installment - credit);
    credit = Math.max(0, credit - installment);
    underpayments.push(underpaid);
    if (underpaid > 0) open.push({ column, remaining: underpaid });
  }
  for (const payment of sorted.filter((each) => caColumnOfPayment(each) === undefined)) {
    payOldest(open, payment, parts);
  }
  for (const part of open) {
    parts.push({ column: part.column, amount: part.remaining, paidDay: restPaidOn });
  }
  const columnPenalties = installments.map((_, column) =>
    sum(...parts.filter((part) => part.column === column).map(caPartPenalty)),
  );
  return {
    installments: [...installments],
    payments: byColumn.map((column) => sum(...column.map((payment) => payment.amount))),
    underpayments,
    parts,
    columnPenalties,
    penalty: roundDollars(sum(...columnPenalties)),
  };
}
