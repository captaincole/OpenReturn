/*
 * Federal estimated tax for 2025: the payments (Form 1040 line 26), the
 * payment with an extension (Schedule 3 line 10) and the answers Form 2210
 * needs to figure the underpayment penalty. Each is an
 * answer the taxpayer states, category estimated_payments. Cade records a
 * payment only when the taxpayer made it.
 *
 * A date is "YYYY-MM-DD": the U.S. postmark for a mailed payment, else the day
 * it was paid (irs-2210-inst-2025::sec::table-1-estimated-tax-payments::b02).
 */

import { CA_PAYMENT_KEYS } from "./caPayments.js";
import { STATE_INCOME_TAX_KEYS } from "./stateIncomeTaxPaid.js";

type FactRow = { key: string; value: unknown; category: string };

const ESTIMATED_TAX_CATEGORY = "estimated_payments";
const PAYMENT_PREFIX = "estimated_tax.payment.";
const DATED_WITHHOLDING_PREFIX = "estimated_tax_penalty.withholding_on.";
const PERIOD_PREFIX = "estimated_tax_penalty.annualized_period.";

export const ESTIMATED_TAX_KEYS = {
  /*
   * The 2024 overpayment applied to 2025 estimated tax, a number. Form 2210
   * treats it as paid on April 15, 2025 (irs-2210-inst-2025::sec::line-11::b01).
   */
  priorYearOverpaymentApplied: "estimated_tax.prior_year_overpayment_applied",
  /*
   * "YYYY-MM-DD": the day of the payment after April 15, 2025 that made the
   * 2024 overpayment (for example a 2024 balance paid on August 1, 2025, then
   * refunded by an amended return and applied to 2025). Form 2210 counts the
   * overpayment on that day (irs-2210-inst-2025::sec::table-1-estimated-tax-payments::b02).
   * Recorded only then; absent, the overpayment counts on April 15, 2025.
   */
  priorYearOverpaymentPaidOn: "estimated_tax.prior_year_overpayment_paid_on",
  /*
   * Schedule 3 line 10: the total paid with Form 4868, by an electronic
   * payment made to get the automatic extension, or with Form 2350, a number
   * in dollars. The fee of a card or electronic payment is not part of it
   * (irs-1040-inst-2025::sec::line-10-4::b01). Recorded only when the taxpayer
   * made such a payment.
   */
  extensionPayment: "estimated_tax.extension_payment",
  /*
   * Form 2210 Part II box A or B: "entire" or "part", recorded only when the
   * taxpayer asks for a waiver (retired after age 62 or disabled in 2024 or
   * 2025, or a casualty, disaster or other unusual circumstance;
   * irs-2210-inst-2025::sec::waiver-of-penalty::b01). A farmer or fisher's
   * request is Form 2210-F box A, either way
   * (irs-2210f-inst-2025::sec::waiver-of-penalty::b01).
   */
  waiverRequest: "estimated_tax_penalty.waiver_request",
  /*
   * Box B: the part of the penalty to waive, a number (the dotted line next to
   * line 19; on Form 2210-F, the dotted line next to line 16).
   */
  waiverAmount: "estimated_tax_penalty.waiver_amount",
  /*
   * "YYYY-MM-DD": the day the 2025 return was (or will be) filed with its
   * balance due paid in full, recorded only when that is before April 15,
   * 2026. Form 2210 counts the tax paid with the return on that day; filed and
   * paid by January 31, 2026, the January 15 installment owes no penalty
   * (irs-2210-inst-2025::sec::line-11::b01, table-1-estimated-tax-payments::b02;
   * 26 U.S.C. 6654(b)(2), 6654(h)). Absent, the payment counts on April 15, 2026.
   */
  returnFiledAndPaidOn: "estimated_tax_penalty.return_filed_and_paid_on",
} as const;

/* Federal income tax withheld on that day. */
export interface DatedAmountFactValue {
  date: string;
  amount: number;
}

export interface DatedAmountFact {
  key: string;
  value: DatedAmountFactValue;
}

/*
 * One estimated tax payment. Only Forms 2210 and 2210-F read the day, so it is
 * left out when the taxpayer does not know it, and the form asks for it when it
 * files. The fact can then hold the amount alone, a number.
 */
export interface EstimatedTaxPaymentFactValue {
  amount: number;
  date?: string;
  /* Stated when the day suggests another year's payment: the taxpayer said it was for 2025. */
  taxYear?: 2025;
}

export interface EstimatedTaxPaymentFact {
  key: string;
  value: EstimatedTaxPaymentFactValue;
}

export type WaiverRequest = "entire" | "part";

/*
 * Schedule AI, one period: amounts from January 1 through the period's last
 * day, as the taxpayer's method of accounting counts them
 * (irs-2210-inst-2025::sec::schedule-ai-annualized-income::b01–b02). Column (d)
 * is the whole year, so it comes from the return. An amount left out is none.
 */
export interface AnnualizedPeriodFactValue {
  /* Line 1: total income minus adjustments, the deductible part of SE tax taken into account. */
  adjustedGrossIncome: number;
  /* Line 4: itemized deductions paid in the period (read only when the return itemizes). */
  itemizedDeductions?: number;
  /* Line 9: the deduction for qualified business income for the period. */
  qbiDeduction?: number;
  /* The period's qualified dividends and net capital gain, for the line 14 tax. */
  qualifiedDividends?: number;
  netCapitalGain?: number;
  /*
   * Line 14 by the Schedule D Tax Worksheet: the period's 28% rate gain and
   * unrecaptured section 1250 gain (irs-2210-inst-2025::sec::line-14::b01;
   * Pub. 505 Worksheet 2-8, lines 5 and 6).
   */
  twentyEightPercentRateGain?: number;
  unrecapturedSection1250Gain?: number;
  /*
   * Line 14 with Form 2555: the foreign earned income and housing amount
   * excluded or deducted for the period (Pub. 505 Worksheet 2-9, line 2).
   */
  foreignExcludedIncome?: number;
  /* Line 14 with Schedule J: the period's elected farm income (Schedule J line 2a). */
  electedFarmIncome?: number;
  /* Line 16: other taxes owed because of events in the period (AMT, NIIT, Additional Medicare Tax, …). */
  otherTaxes?: number;
  /* Line 18: the credits of Part I lines 1 and 3 earned in the period, figured on annualized items. */
  credits?: number;
  /* Line 28: net profit from all trades or businesses in the period (before the 92.35%). */
  selfEmploymentProfit?: number;
  /*
   * Line 28: the Conservation Reserve Program payments in that profit that
   * Schedule SE line 1b takes out (a recipient of social security retirement
   * or disability benefits). The period's own Schedule SE worksheet takes them
   * out too (irs-2210-inst-2025::sec::line-28::b01).
   */
  conservationReservePayments?: number;
  /* Line 30: wages in the period subject to social security tax. */
  socialSecurityWages?: number;
  /*
   * Lines 28 and 30 of the other spouse's Part II, when both spouses file
   * Schedule SE on a joint return: "complete a separate Part II for each
   * spouse" (irs-2210-inst-2025::sec::part-ii-annualized-self-employment-tax::b01).
   * The three fields above are then the taxpayer's.
   */
  spouseSelfEmploymentProfit?: number;
  spouseConservationReservePayments?: number;
  spouseSocialSecurityWages?: number;
}

/* Schedule AI columns (a)–(c); column (d) is the year on the return. */
export const ANNUALIZED_PERIODS = ["a", "b", "c"] as const;
export type AnnualizedPeriod = (typeof ANNUALIZED_PERIODS)[number];

export function makeEstimatedTaxPaymentFactKey(paymentSlug: string): string {
  return `${PAYMENT_PREFIX}${paymentSlug}`;
}

/* Box D: withholding on the dates it was actually withheld, one fact per date. */
export function makeDatedWithholdingFactKey(slug: string): string {
  return `${DATED_WITHHOLDING_PREFIX}${slug}`;
}

export function makeAnnualizedPeriodFactKey(period: AnnualizedPeriod): string {
  return `${PERIOD_PREFIX}${period}`;
}

function hasPrefix(key: string, prefix: string): boolean {
  return key.startsWith(prefix) && key.length > prefix.length;
}

export const isEstimatedTaxPaymentFactKey = (key: string): boolean =>
  hasPrefix(key, PAYMENT_PREFIX);

/* An amount as the forms read it: 0 is one, "1,000" is not. */
export const isDollars = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

/* A payment as the forms read it, the amount 0 for none; undefined when the value states no 2025 amount. */
export function estimatedTaxPaymentOf(value: unknown): EstimatedTaxPaymentFactValue | undefined {
  const fields = typeof value === "object" && value ? value : { amount: value || 0 };
  const { amount, date, taxYear } = fields as Record<string, unknown>;
  const day = date ?? undefined;
  if (!isDollars(amount) || (day !== undefined && typeof day !== "string")) return undefined;
  if (taxYear !== undefined && taxYear !== 2025) return undefined;
  return { amount, date: day, taxYear };
}

/*
 * Every 2025 estimated tax payment, in the order recorded. The key alone names
 * one, as it does the applied overpayment: one recorded in another category counts.
 */
export function getEstimatedTaxPaymentFacts(
  facts: ReadonlyArray<FactRow>,
): EstimatedTaxPaymentFact[] {
  return facts.flatMap(({ key, value }) => {
    const payment = isEstimatedTaxPaymentFactKey(key) ? estimatedTaxPaymentOf(value) : undefined;
    return payment?.amount ? [{ key, value: payment }] : [];
  });
}

/* The payments whose day Form 2210 or Form 2210-F asks for, once it files. */
export const undatedPaymentKeys = (payments: readonly EstimatedTaxPaymentFact[]): string[] =>
  payments.filter(({ value }) => value.date === undefined).map(({ key }) => key);

/* The payments that are one total for the return. */
const PAYMENT_TOTAL_KEYS = new Set<string>([
  ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied,
  ESTIMATED_TAX_KEYS.extensionPayment,
  ...Object.values(CA_PAYMENT_KEYS),
  ...Object.values(STATE_INCOME_TAX_KEYS),
]);
export const isPaymentTotalKey = (key: string): boolean => PAYMENT_TOTAL_KEYS.has(key);

/*
 * A payment stated in a way no form can read ("1,000"). The forms would count it
 * as none with no word, so record-tax-facts refuses it and a saved one is a
 * pending fact. A saved null or false states none.
 */
export function isUnreadablePayment({ key, value }: { key: string; value?: unknown }): boolean {
  if (isEstimatedTaxPaymentFactKey(key)) return estimatedTaxPaymentOf(value) === undefined;
  return isPaymentTotalKey(key) && !isDollars(value || 0);
}

export function getDatedWithholdingFacts(facts: ReadonlyArray<FactRow>): DatedAmountFact[] {
  return facts
    .filter(
      (row) =>
        row.category === ESTIMATED_TAX_CATEGORY && hasPrefix(row.key, DATED_WITHHOLDING_PREFIX),
    )
    .map((row) => ({ key: row.key, value: row.value as DatedAmountFactValue }));
}

export function isWaiverRequest(value: unknown): value is WaiverRequest {
  return value === "entire" || value === "part";
}
