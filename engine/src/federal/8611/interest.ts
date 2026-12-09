/*
 * Line 11: interest on the line 10 recapture (irs-8611-form-2025::sec::line-11::b01).
 * "Figure the interest separately for each prior tax year for which a credit is
 * being recaptured", at the overpayment rate of section 6621(a)(1), compounded
 * daily, from the due date (not including extensions) of the prior year's
 * return until the earlier of (a) the due date (not including extensions) of
 * the recapture-year return or (b) the date the recapture-year return is filed
 * and any income tax due for that year has been fully paid. The daily
 * compounding is Form 8621's (federal/8621/interest.ts), on the section 6621
 * table for individuals (data/underpaymentRates.ts): for an individual the
 * overpayment rate and the underpayment rate are the same since 1999
 * (QUESTIONS.md).
 *
 * Line 10 is shared among the prior years in proportion to each year's weight
 * (credit less its Line 2 Worksheet i, or each year's section 42(j)(2)
 * recapture amount on a subsequent partial decrease). The interest keeps its
 * cents and rounds once.
 */

import { roundDollars, sum } from "../../money.js";
import { compoundedInterest, returnDueDate, utcDate } from "../8621/interest.js";
import { interestEndDate } from "../8697/interest.js";

/* One prior year's share of the credit subject to recapture. */
export interface InterestYear {
  taxYear: number;
  weight: number;
}

export type InterestResult = { kind: "figured"; amount: number } | { kind: "gap"; reason: string };

export const NO_PRIOR_YEAR_CREDIT =
  "Line 11 places the interest in the prior years of the credit (irs-8611-form-2025::sec::line-11::b01), and the fact lists no prior year with a credit above 0.";
export const PAST_RATE_TABLE =
  "Line 11 needs a section 6621 rate for a day the engine's table does not hold (data/underpaymentRates.ts).";
export const INVALID_FILED_AND_PAID_ON =
  "Line 11 needs a valid YYYY-MM-DD filing-and-payment date (irs-8611-form-2025::sec::line-11::b01); the stated filedAndPaidOn date could not be parsed.";

/* The interest on line 10, whole dollars; 0 when line 10 is 0. */
export function recaptureInterest(
  line10: number,
  years: readonly InterestYear[],
  recaptureYear: number,
  filedAndPaidOn?: string,
): InterestResult {
  if (line10 === 0) return { kind: "figured", amount: 0 };
  if (filedAndPaidOn !== undefined && utcDate(filedAndPaidOn) === undefined) {
    return { kind: "gap", reason: INVALID_FILED_AND_PAID_ON };
  }
  const prior = years.filter((year) => year.taxYear < recaptureYear && year.weight > 0);
  const total = sum(...prior.map((year) => year.weight));
  if (!(total > 0)) return { kind: "gap", reason: NO_PRIOR_YEAR_CREDIT };
  const end = interestEndDate(recaptureYear, filedAndPaidOn);
  const amounts: number[] = [];
  for (const year of prior) {
    const amount = compoundedInterest(
      (line10 * year.weight) / total,
      returnDueDate(year.taxYear),
      end,
    );
    if (amount === undefined) return { kind: "gap", reason: PAST_RATE_TABLE };
    amounts.push(amount);
  }
  return { kind: "figured", amount: roundDollars(sum(...amounts)) };
}
