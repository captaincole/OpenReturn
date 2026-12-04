/*
 * Form 540NR lines 91 to 125: the health coverage penalty, overpaid tax or
 * tax due, the amount you owe, penalties and the refund. Form 540NR has no
 * use tax line; where the arithmetic is Form 540's, the line is Form 540's
 * rule on the Form 540NR lines (fromForm540.ts).
 */

import { isUnsupported } from "../../../lineAmount.js";
import { atLeast, numberOrBlank } from "../../../money.js";
import type { Unsupported } from "../../../types.js";
import {
  line100TaxDue,
  line111AmountYouOwe,
  line112InterestAndPenalties,
  line114TotalAmountDue,
  line115RefundOrNoAmountDue,
  line92FullYearHealthCoverage,
  line97OverpaidTax,
  line98AppliedTo2026EstimatedTax,
  line99OverpaidTaxAvailable,
} from "../540/refundOrAmountDue.js";
import type { Form540NRFilingInfo } from "./filingInfo.js";
import { gapFor, type Form540NRForm, type Form540NRLine } from "./form540NRBinding.js";
import { fromForm540 } from "./fromForm540.js";
import { line74TotalTax } from "./otherTaxes.js";
import { line88TotalPayments } from "./payments.js";
import type { Form540NR } from "./types.js";

export const line91FullYearHealthCoverage = fromForm540<
  "2.line.91_full_year_health_coverage",
  "line.92_full_year_health_coverage"
>(line92FullYearHealthCoverage);

/*
 * Line 91: the penalty "from form FTB 3853, Part IV, line 1"
 * (ca-540nr-booklet-2025::sec::isr-penalty::b01). FTB 3853 is figured for
 * Form 540 only: a named gap when the household lacked coverage and the
 * return needs the form; blank otherwise.
 */
export const line91IsrPenalty: Form540NRLine<"2.line.91_isr_penalty"> = (_, info) =>
  gapFor(info, "form-3853");

/*
 * Lines 88 and 91 as figured. The form accessor reads a line that is a gap
 * as blank, so lines 92 and 93 take each from its rule: a gap on either one
 * (FTB 3514 or FTB 3541 on line 88, FTB 3853 on line 91) is their gap, never
 * $0. A blank line 91 is no penalty.
 */
function paymentsAndPenalty(form: Form540NRForm, info: Form540NRFilingInfo) {
  const payments = line88TotalPayments(form, info);
  const penalty = line91IsrPenalty(form, info) ?? 0;
  const gap = [payments, penalty].find(isUnsupported);
  return { gap, payments: numberOrBlank(payments), penalty: numberOrBlank(penalty) ?? 0 };
}

/* Line 92: "If line 88 is more than line 91, subtract line 91 from line 88" (the form), 0 when not. */
export const line92PaymentsAfterIsrPenalty: Form540NRLine<
  "2.line.92_payments_after_isr_penalty"
> = (form, info) => {
  const { gap, payments, penalty } = paymentsAndPenalty(form, info);
  if (gap) return gap;
  if (payments === undefined) return undefined;
  return atLeast(0, payments - penalty);
};

/* Line 93: "If line 91 is more than line 88, subtract line 88 from line 91" (the form); blank otherwise. */
export const line93IsrPenaltyBalance: Form540NRLine<"2.line.93_isr_penalty_balance"> = (
  form,
  info,
) => {
  const { gap, payments, penalty } = paymentsAndPenalty(form, info);
  if (gap) return gap;
  const balance = penalty - atLeast(0, payments);
  return balance > 0 ? balance : undefined;
};

/*
 * The gap of a line the refund lines take: the total tax (line 74), the
 * payments after the penalty (line 92) or the penalty balance (line 93).
 * Form 540's rules read a blank line as $0 (a blank line 92 would bill the
 * whole tax), so each refund line takes that gap first.
 */
function balanceGap(form: Form540NRForm, info: Form540NRFilingInfo): Unsupported | undefined {
  return [
    line74TotalTax(form, info),
    line92PaymentsAfterIsrPenalty(form, info),
    line93IsrPenaltyBalance(form, info),
  ].find(isUnsupported);
}

const withBalanceGap =
  <K extends keyof Form540NR>(line: Form540NRLine<K>): Form540NRLine<K> =>
  (form, info) =>
    balanceGap(form, info) ?? line(form, info);

// Lines 101 to 104 (::line-101-overpaid-tax::b01, ::line-103-overpaid-tax-available-this-year::b01, ::line-104-tax-due::b01).
export const line101OverpaidTax = withBalanceGap(
  fromForm540<"2.line.101_overpaid_tax", "line.97_overpaid_tax">(line97OverpaidTax),
);
/*
 * Line 102: "Apply all or part of the amount on line 101 to your estimated tax
 * for 2026" (::line-102-amount-you-want-applied-to-your::b01): Form 540 line
 * 98's rule on the stated amount, never more than line 101, blank when the
 * whole overpayment is refunded. On an amended return (Schedule X files):
 * "Enter zero on amended Form 540NR, line 102 and get the instructions for
 * Schedule X" (::amount-you-want-applied-to-your-2026-estimated-tax::b01).
 */
const form540Line98 = fromForm540<
  "2.line.102_applied_to_2026_estimated_tax",
  "line.98_applied_to_2026_estimated_tax"
>(line98AppliedTo2026EstimatedTax);

export const line102AppliedTo2026EstimatedTax: Form540NRLine<
  "2.line.102_applied_to_2026_estimated_tax"
> = (form, info) => {
  if (info.mustFile?.["schedule-x"]?.value === true) return 0;
  // A stated amount is capped at line 101, so it takes line 101's gap; a full refund applies nothing.
  if (info.refundFullOverpaymentCA === false) return withBalanceGap(form540Line98)(form, info);
  return form540Line98(form, info);
};

export const line103OverpaidTaxAvailable = withBalanceGap(
  fromForm540<"2.line.103_overpaid_tax_available", "line.99_overpaid_tax_available">(
    line99OverpaidTaxAvailable,
  ),
);
export const line104TaxDue = withBalanceGap(
  fromForm540<"3.line.104_tax_due", "line.100_tax_due">(line100TaxDue),
);

// Line 121: "Add line 93, line 104, and line 120" (the form), Form 540 line 111's rule.
export const line121AmountYouOwe = withBalanceGap(
  fromForm540<"4.line.121_amount_you_owe", "line.111_amount_you_owe">(line111AmountYouOwe),
);

/*
 * Line 122: "Do not reduce the amount on line 101 or increase the amount on
 * line 104 by any penalty or interest amounts. Enter on line 122 the amount of
 * interest and penalties" (::interest-and-penalties::b01). Form 540 line 112's
 * rule: the stated amount paid with the return; blank with none (the FTB bills).
 */
export const line122InterestAndPenalties = fromForm540<
  "4.line.122_interest_and_late_penalties",
  "line.112_interest_and_late_penalties"
>(line112InterestAndPenalties);

/*
 * Line 123: the penalty from FTB 5805 or FTB 5805F
 * (ca-540nr-booklet-2025::sec::line-123-underpayment-of-estimated-tax::b02).
 * Both are figured for Form 540 only: a named gap when the return needs one,
 * blank otherwise (the FTB figures the penalty and sends a bill, ::b01).
 */
export const line123UnderpaymentEstimatedTax: Form540NRLine<
  "4.line.123_underpayment_estimated_tax"
> = (_, info) => gapFor(info, "form-5805", "form-5805f");
export const line123Ftb5805Attached: Form540NRLine<"4.line.123_ftb_5805_attached"> = (_, info) =>
  gapFor(info, "form-5805");
export const line123Ftb5805FAttached: Form540NRLine<"4.line.123_ftb_5805f_attached"> = (_, info) =>
  gapFor(info, "form-5805f");

// Lines 124 and 125 (::line-124-total-amount-due::b01, ::refund-and-direct-deposit::b01): Form 540 lines 114 and 115.
export const line124TotalAmountDue = withBalanceGap(
  fromForm540<"4.line.124_total_amount_due", "line.114_total_amount_due">(line114TotalAmountDue),
);
export const line125RefundOrNoAmountDue = withBalanceGap(
  fromForm540<"4.line.125_refund_or_no_amount_due", "line.115_refund_or_no_amount_due">(
    line115RefundOrNoAmountDue,
  ),
);
