/*
 * Part I line 13c, installment sales
 * (ca-540-sched-p-inst-2025::sec::line-13c-installment-sales::b01). Two cases
 * put an amount on the line, and each one turns on a payment received this
 * year for an installment sale made in a given span of dates:
 * - "a non-dealer disposition of property that occurred after August 16, 1986,
 *   but before January 1, 1990" whose obligation fell under the proportionate
 *   disallowance rule: the income is refigured without the installment method;
 * - "installment sale payments in the current year for sales of QSBS made
 *   before January 1, 2013" whose gain R&TC 18152.5 excluded, in taxable years
 *   beginning from January 1, 2008: half the excluded amount.
 * The installment sale facts (Form 6252, FTB 3805E) hold the date of sale and
 * this year's payments, not the obligation's rule or the stock's status. So
 * a sale in either span with a payment this year asks the taxpayer to state the
 * line (ca_amt.adjustment.installment_sales; 0 is an answer), and line 13c
 * waits until then. Box B of Form 540 sends such a return to Schedule P
 * ("Income from installment sales of certain property",
 * ca-540-inst-2025::sec::box-b::b01; law audit 540-F11).
 */

import { CA_AMT_ADJUSTMENT_KEYS, readInstallmentSaleFacts } from "../../../facts/index.js";
import { num, type ResolverInputs } from "../../../resolverInputs.js";

/* The spans of sale dates, first and last day, as YYYY-MM-DD (which sort as text). */
const PROPORTIONATE_DISALLOWANCE = { first: "1986-08-17", last: "1989-12-31" };
const QSBS_EXCLUSION = { first: "2008-01-01", last: "2012-12-31" };

const within = (date: string, span: { first: string; last: string }) =>
  date >= span.first && date <= span.last;

/* An installment sale made in either span, with a payment received this year. */
export function hasLine13cSale(inputs: ResolverInputs): boolean {
  return readInstallmentSaleFacts(inputs.facts).sales.some(
    ({ value }) =>
      value.paymentsThisYear > 0 &&
      (within(value.dateSold, PROPORTIONATE_DISALLOWANCE) ||
        within(value.dateSold, QSBS_EXCLUSION)),
  );
}

/* The answer line 13c waits for: listed only for such a sale. */
export function installmentSalesAnswer(inputs: ResolverInputs): Record<string, unknown> {
  const key = CA_AMT_ADJUSTMENT_KEYS.installmentSales;
  return hasLine13cSale(inputs) ? { [key]: num(inputs, key) } : {};
}

/* Line 13c waits: such a sale and no stated amount. */
export const installmentSalesWaits = (inputs: ResolverInputs): boolean =>
  hasLine13cSale(inputs) && num(inputs, CA_AMT_ADJUSTMENT_KEYS.installmentSales) === undefined;
