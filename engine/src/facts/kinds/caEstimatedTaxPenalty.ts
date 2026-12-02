/*
 * FTB 5805 answers: how and when a California individual paid the 2025
 * estimated tax, for the underpayment penalty (ca-5805-inst-2025). Each is an
 * answer the taxpayer states, category estimated_payments; none has an
 * official document. The 2025 Form 540-ES total is CA_PAYMENT_KEYS.estimatedTax
 * and the applied 2024 overpayment is CA_PAYMENT_KEYS.priorYearOverpaymentApplied.
 *
 * A date is "YYYY-MM-DD": the day the payment was made.
 */

import { isCaFarmerWaiver, type CaFarmerWaiverFactValue } from "./caFarmerEstimatedTax.js";

type FactRow = { key: string; value: unknown; category: string };

const CATEGORY = "estimated_payments";
const PAYMENT_PREFIX = "ca_estimated_tax_penalty.payment_on.";
const PERIOD_PREFIX = "ca_estimated_tax_penalty.annualized_period.";

export const CA_ESTIMATED_TAX_PENALTY_KEYS = {
  /*
   * One fact per 2025 Form 540-ES payment, key `payment_on.<slug>`, value
   * CaDatedAmountFactValue. Together they add up to CA_PAYMENT_KEYS.estimatedTax.
   * While they do not, FTB 5805 lists this stem as its pending input.
   */
  paymentOn: "ca_estimated_tax_penalty.payment_on",
  /*
   * Part I question 1 and General Information C: a request to waive part or all
   * of the penalty, { amount, explanation } (CaFarmerWaiverFactValue). Recorded
   * only when the taxpayer asks for a waiver.
   */
  waiver: "ca_estimated_tax_penalty.waiver",
  /*
   * Part I question 3: the California tax actually withheld in each of the four
   * periods (CaUnevenWithholdingFactValue). Recorded only when withholding was not
   * even and the taxpayer can show the amounts and dates.
   */
  unevenWithholding: "ca_estimated_tax_penalty.uneven_withholding",
  /*
   * The day the rest of the underpayment was paid in full, "YYYY-MM-DD".
   * Recorded only when it was paid before April 15, 2026; absent, the penalty
   * runs to April 15, 2026, the latest day the form counts.
   */
  underpaymentPaidOn: "ca_estimated_tax_penalty.underpayment_paid_on",
  /*
   * General Information I: true when the 2025 return was filed and the whole
   * balance paid before February 1, 2026. Recorded only then; it needs the day
   * paid (underpaymentPaidOn).
   */
  filedAndPaidBeforeFebruary1: "ca_estimated_tax_penalty.filed_and_paid_before_february_1",
} as const;

export type CaEstimatedTaxWaiverFactValue = CaFarmerWaiverFactValue;
export const isCaEstimatedTaxWaiver = isCaFarmerWaiver;

/* A 2025 Form 540-ES payment on the day it was made. */
export interface CaDatedAmountFactValue {
  date: string;
  amount: number;
}

/* Part I line 3: the amounts withheld by each date, in dollars. */
export interface CaUnevenWithholdingFactValue {
  april15: number;
  june15: number;
  september15: number;
  january15: number;
}

/*
 * Part III, one period: amounts from January 1, 2025 through the period's last
 * day (column (a) March 31, (b) May 31, (c) August 31). Column (d) is the year
 * on the return. Both AGIs are required; an optional amount left out is none.
 */
export interface CaAnnualizedPeriodFactValue {
  /* Line 1: total income less adjustments, California amounts. */
  californiaAgi: number;
  /* Federal Annualized Income Worksheet line 1: federal AGI for the period. */
  federalAgi: number;
  /* Line 4: California itemized deductions paid in the period; read only when the return itemizes. */
  itemizedDeductions?: number;
  /*
   * Federal Annualized Income Worksheet line 2 for the period: federal Schedule A
   * lines 4, 9 and 15 plus gambling losses in line 16.
   */
  deductionsNotLimited?: number;
  /* Line 13: special credits for events in the period. */
  credits?: number;
  /* Line 14b: the alternative minimum tax figured on the period's annualized income. */
  alternativeMinimumTax?: number;
}

/* Part III columns (a) to (c); column (d) is the return. */
export const CA_ANNUALIZED_PERIODS = ["a", "b", "c"] as const;
export type CaAnnualizedPeriod = (typeof CA_ANNUALIZED_PERIODS)[number];

export function makeCaEstimatedTaxPaymentFactKey(slug: string): string {
  return `${PAYMENT_PREFIX}${slug}`;
}

export function makeCaAnnualizedPeriodFactKey(period: CaAnnualizedPeriod): string {
  return `${PERIOD_PREFIX}${period}`;
}

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isOptionalNumber = (value: unknown) => value === undefined || isNumber(value);

export function isCaDatedAmount(value: unknown): value is CaDatedAmountFactValue {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Partial<CaDatedAmountFactValue>;
  return typeof row.date === "string" && isNumber(row.amount);
}

export function isCaUnevenWithholding(value: unknown): value is CaUnevenWithholdingFactValue {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Partial<CaUnevenWithholdingFactValue>;
  return [row.april15, row.june15, row.september15, row.january15].every(isNumber);
}

export function isCaAnnualizedPeriod(value: unknown): value is CaAnnualizedPeriodFactValue {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Partial<CaAnnualizedPeriodFactValue>;
  return (
    isNumber(row.californiaAgi) &&
    isNumber(row.federalAgi) &&
    [
      row.itemizedDeductions,
      row.deductionsNotLimited,
      row.credits,
      row.alternativeMinimumTax,
    ].every(isOptionalNumber)
  );
}

/* Every dated 2025 Form 540-ES payment, in the order recorded. */
export function getCaEstimatedTaxPaymentFacts(
  facts: ReadonlyArray<FactRow>,
): Array<{ key: string; value: CaDatedAmountFactValue }> {
  return facts
    .filter(
      (row) =>
        row.category === CATEGORY &&
        row.key.startsWith(PAYMENT_PREFIX) &&
        row.key.length > PAYMENT_PREFIX.length &&
        isCaDatedAmount(row.value),
    )
    .map((row) => ({ key: row.key, value: row.value as CaDatedAmountFactValue }));
}
