/*
 * The calendar of FTB 5805 for 2025: the four due dates, the two penalty rate
 * periods and the short method's factors. The day arithmetic is Form 2210's
 * (federal/2210/dates.ts): a day is a whole number of days since 1970-01-01.
 */

import { dayNumber, type DayNumber } from "../../../federal/2210/dates.js";

function knownDay(date: string): DayNumber {
  const day = dayNumber(date);
  if (day === undefined) throw new Error(`FTB 5805 calendar: bad date ${date}`);
  return day;
}

/*
 * Worksheet II columns (a) to (d): April 15, June 15 and September 15, 2025,
 * and January 15, 2026 (ca-5805-inst-2025::sec::h-due-dates-for-estimated-tax-installments::b01).
 * June 15, 2025 is a Sunday: "the deadline to file and pay without penalty is
 * extended to the next business day", which countedDay (federal/2210/dates.ts) applies.
 */
export const CA_DUE_DATES_2025: readonly DayNumber[] = [
  knownDay("2025-04-15"),
  knownDay("2025-06-15"),
  knownDay("2025-09-15"),
  knownDay("2026-01-15"),
];

/*
 * The required installments: 30%, 40%, 0% and 30% of the required annual
 * payment (ca-5805-inst-2025::sec::general-information::b01; Worksheet II line 1,
 * part-i-figure-your-underpayment::b01; Part III line 19, ca-5805-face-2025::sec::face-part-iii-2::b01).
 * Withholding counts as paid in the same shares (part-i-figure-your-underpayment::b01).
 */
export const INSTALLMENT_SHARES = [0.3, 0.4, 0, 0.3] as const;

/*
 * "8% 4-15-25 through 6-30-25; 7% 7-1-25 through 4-15-26"
 * (ca-5805-inst-2025::sec::k-penalty-rates::b01). Each period counts the days
 * after its starting day through its last day: Worksheet II's maximum days are
 * 76 and 289 for column (a), 15 and 289 for (b), 212 for (c) and 90 for (d)
 * (part-ii-figure-the-penalty::b02). "A year is 365 days" (b04).
 */
export interface CaRatePeriod {
  last: DayNumber;
  rate: number;
}

export const CA_RATE_PERIODS_2025: readonly CaRatePeriod[] = [
  { last: knownDay("2025-06-30"), rate: 0.08 },
  { last: knownDay("2026-04-15"), rate: 0.07 },
];

export const CA_DAYS_IN_YEAR = 365;

/* Worksheet II line 12 and Part II line 12 count no day after April 15, 2026. */
export const CA_PENALTY_END_2025 = knownDay("2026-04-15");

/* General Information I: a return filed and paid before February 1, 2026 replaces the 4th installment. */
export const EARLY_RETURN_LAST_DAY = knownDay("2026-01-31");

/* Part II line 11: "Multiply line 10 by .05028767" (ca-5805-face-2025::sec::face-part-ii::b02). */
export const SHORT_METHOD_FACTOR = 0.05028767;

/* Part II line 12: "Amount on line 10 X Number of days paid before 4/15/26 X .00019" (same block). */
export const SHORT_METHOD_DAILY_RATE = 0.00019;
