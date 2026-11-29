/*
 * FTB 3870, Election for Refundable Credit: the pure arithmetic of its lines.
 * Line 1 lists each credit the $5,000,000 limit disallowed, line 2 adds them
 * and line 3 is the yearly fifth that is paid in the refundable period.
 */

import { roundDollars, sum } from "../../../money.js";

/*
 * "For taxable years beginning on or after January 1, 2024, and before
 * January 1, 2027, there is a $5,000,000 limitation on the application of
 * business credits. The total of all business credits ... may not reduce the
 * 'net tax' ... by more than $5,000,000" (ca-3870-inst-2025::sec::general-information::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/*
 * Line 3: "Multiply line 2 by 20% (.20)" (ca-3870-face-2025::sec::face-page-1::b01);
 * "Annual refundable credit amount means 20% of the credit amount being
 * elected to be refundable" (ca-3870-inst-2025::sec::b-definitions::b01).
 */
export const ANNUAL_REFUNDABLE_SHARE = 0.2;

/* Line 1 has ten rows, a to j (the form). */
export const LINE_1_ROWS = 10;

/*
 * The refundable period: "the first five consecutive taxable years beginning
 * the third taxable year after the taxable year that the taxpayer makes an
 * election" (ca-3870-inst-2025::sec::b-definitions::b02); for 2025, "taxable
 * years 2028 through 2032" (ca-3870-inst-2025::sec::line-1::b02). No line of
 * the 2025 return receives a payment.
 */
export const REFUNDABLE_PERIOD_START_YEARS_AFTER = 3;
export const REFUNDABLE_PERIOD_YEARS = 5;

/*
 * The limit can disallow a credit only when the tax is above it: credits can
 * never reduce the tax by more than the tax. Form 540 line 35 is the tax the
 * credit forms test (3503/lines.ts, limitCanBind).
 */
export const limitCanBind = (tax: number): boolean => tax > BUSINESS_CREDIT_LIMIT;

/*
 * Column (c) of one row: the amount from the credit form's line "credit
 * amounts to be elected as refundable in future years"
 * (ca-3870-inst-2025::sec::line-1::b01), in whole dollars.
 */
export const column1c = (amount: number): number => roundDollars(amount);

/* Line 2: "Enter the sum of all amounts entered in line 1, column (c)" (ca-3870-inst-2025::sec::line-1::b02). */
export const line2 = (columnC: readonly number[]): number => sum(...columnC);

/*
 * Line 3: "20% of your total election for refundable credit in line 2, that
 * you can claim in taxable years 2028 through 2032" (ca-3870-inst-2025::sec::line-1::b02),
 * rounded to the nearest dollar.
 */
export const line3 = (line2Amount: number): number =>
  roundDollars(line2Amount * ANNUAL_REFUNDABLE_SHARE);

/* The taxable years in which line 3 is paid: 2028 to 2032 for a 2025 election. */
export function refundableYears(electionYear: number): number[] {
  const first = electionYear + REFUNDABLE_PERIOD_START_YEARS_AFTER;
  return Array.from({ length: REFUNDABLE_PERIOD_YEARS }, (_, index) => first + index);
}
