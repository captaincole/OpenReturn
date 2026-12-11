/*
 * Column (e) with a qualified small employer health reimbursement arrangement
 * (QSEHRA, W-2 box 12 code FF). "If the QSEHRA is affordable for a month, no
 * PTC is allowed for the month. If the QSEHRA is unaffordable for a month, you
 * must reduce the monthly PTC (but not below -0-) by the monthly permitted
 * benefit amount" (irs-8962-inst-2025::sec::what-s-new::b02, b03;
 * usc-26-2025::sec::s36b::c-4-A, c-4-B). Pub. 974's Worksheet N decides
 * affordability and Worksheet Q figures column (e); the months and amounts are
 * the stated answer PREMIUM_TAX_CREDIT_KEYS.qsehra (facts/kinds/qsehra.ts).
 */

import type { QsehraMonth } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

/* Worksheet N line 2: Form 8962 line 3 times 0.0902 (irs-pub-974-2025::sec::qualified-small-employer-health::b06). */
const AFFORDABILITY_PERCENTAGE = 0.0902;
const MONTHS_IN_YEAR = 12;

/*
 * Worksheet N, for one month: line 4 (line 3 of Form 8962 times 0.0902,
 * divided by 12) against line 8 (the self-only SLCSP premium less the monthly
 * self-only permitted benefit). "If line 4 is greater than or equal to line 8,
 * the QSEHRA is considered affordable" (qualified-small-employer-health::b08).
 * A separate worksheet for each part of the year with a different premium or
 * employer (b10) is the same test month by month.
 */
export function qsehraAffordable(entry: QsehraMonth, householdIncome: number): boolean {
  const line4 = (householdIncome * AFFORDABILITY_PERCENTAGE) / MONTHS_IN_YEAR;
  const line8 = entry.selfOnlySlcspPremium - entry.selfOnlyPermittedBenefit;
  return line4 >= line8;
}

/* Worksheet Q column B for a month: column A itself when affordable, else the monthly permitted benefit. */
function columnB(entry: QsehraMonth, columnA: number, householdIncome: number): number {
  return qsehraAffordable(entry, householdIncome) ? columnA : entry.permittedBenefit;
}

/*
 * Lines 12–23, column (e), for a month the QSEHRA was provided: Worksheet Q
 * Part III column C, column A (the smaller of columns (a) and (d)) less
 * column B, not below -0- (irs-pub-974-2025::sec::part-iii-monthly-calculation::b01;
 * instructions-for-worksheet-q-part-iii::b01). An affordable month is -0-
 * (qualified-small-employer-health::b08).
 */
export function monthlyQsehraCredit(
  entry: QsehraMonth,
  smallerOfAOrD: number,
  householdIncome: number,
): number {
  const reduction = columnB(entry, smallerOfAOrD, householdIncome);
  return roundDollars(atLeast(0, smallerOfAOrD - reduction));
}

/*
 * Line 11, column (e): line 23 of Worksheet Q (the smaller of line 11 columns
 * (a) and (d)) less, for each month provided, the smaller of that amount over
 * 12 and column B. That is Part III's line 27 (line 22 plus line 26), which
 * equals Part II's line 8 when every month is unaffordable with one benefit,
 * and Worksheet N's line 13 when every month is affordable
 * (part-ii-annual-calculation::b01; part-iii-monthly-calculation::b01, b02;
 * qualified-small-employer-health::b08, b09). Cents are kept and the result is
 * rounded once.
 */
export function annualQsehraCredit(
  months: readonly QsehraMonth[],
  smallerOfAOrD: number,
  householdIncome: number,
): number {
  const columnA = smallerOfAOrD / MONTHS_IN_YEAR;
  const reductions = months.map((entry) =>
    Math.min(columnA, columnB(entry, columnA, householdIncome)),
  );
  return roundDollars(atLeast(0, smallerOfAOrD - sum(...reductions)));
}
