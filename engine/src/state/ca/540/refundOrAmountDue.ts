/*
 * Form 540 lines 91 to 115: use tax, health coverage, overpaid tax or tax
 * due, contributions, the amount you owe, penalties and the refund.
 */

import { atLeast, numberOrBlank, roundDollars, sum } from "../../../money.js";
import { isrPenalty } from "../3853/isrPenalty.js";
import type { Form540Form, Form540Line } from "./form540Binding.js";
import { amountYouOwe, estimatedUseTax, excessOf } from "./lines.js";

/*
 * Line 91: the stated use tax. With the Estimated Use Tax Lookup Table chosen
 * for the individual non-business items under $1,000, the worksheet's line 5
 * adds "the use tax amount due from the Estimated Use Tax Lookup Table" to
 * the use tax figured on the other purchases
 * (ca-540-inst-2025::sec::use-tax-worksheet-see-instructions-below::b01): the
 * stated amount (0 when none) plus the table's amount for line 17
 * (::estimated-use-tax-lookup-table::b01, lines.ts).
 */
export const line91UseTax: Form540Line<"line.91_use_tax"> = (form, info) => {
  if (info.form540Answers?.useTaxLookupTable !== true) return info.useTaxOwed;
  const caAgi = numberOrBlank(form["line.17_ca_agi"]);
  if (caAgi === undefined) return undefined;
  return sum(roundDollars(info.useTaxOwed), estimatedUseTax(caAgi));
};

/*
 * Line 94, as the form prints it: "Use Tax balance. If line 91 is more than
 * line 78, subtract line 78 from line 91" (ca-540-face-2025::sec::face-page-3::b02);
 * blank otherwise, and while line 78 waits.
 */
export const line94UseTaxBalance: Form540Line<"line.94_use_tax_balance"> = (form) => {
  const useTax = numberOrBlank(form["line.91_use_tax"]);
  const payments = numberOrBlank(form["line.78_total_payments"]);
  if (useTax === undefined || payments === undefined) return undefined;
  return excessOf(useTax, payments);
};

/*
 * Line 98: "Apply all or part of the amount on line 97 to your estimated tax
 * for 2026" (ca-540-inst-2025::sec::line-98-amount-you-want-applied-to-your-2026-estimated-tax::b01).
 * Blank when the whole overpayment is refunded
 * (decisions.refund.refund_full_overpayment_ca); else the stated amount, never
 * more than line 97. On an amended return (Schedule X files) blank: the amount
 * goes on Schedule X line 10 ("Enter zero on amended Form 540NR, line 102 and
 * get the instructions for Schedule X",
 * ca-540nr-booklet-2025::sec::amount-you-want-applied-to-your-2026-estimated-tax::b01;
 * QUESTIONS.md).
 */
export const line98AppliedTo2026EstimatedTax: Form540Line<
  "line.98_applied_to_2026_estimated_tax"
> = (form, info) => {
  if (info.mustFile?.["schedule-x"]?.value === true) return undefined;
  if (info.refundFullOverpaymentCA !== false) return undefined;
  const overpaid = numberOrBlank(form["line.97_overpaid_tax"]);
  const stated = roundDollars(info.form540Answers?.appliedTo2026EstimatedTax);
  if (overpaid === undefined || stated === undefined || overpaid <= 0 || stated <= 0) {
    return undefined;
  }
  return stated < overpaid ? stated : overpaid;
};

// MANUAL EDIT: bound by hand; the generator emitted a TODO here.
export const line91NoUseTaxOwed: Form540Line<"line.91_no_use_tax_owed"> = (_, info) =>
  info.useTaxZeroReason;

export const line92FullYearHealthCoverage: Form540Line<"line.92_full_year_health_coverage"> = (
  _,
  info,
) => info.fullYearMEC;

/*
 * Line 92: "Enter your individual shared responsibility penalty from form FTB
 * 3853, Part IV, line 1" (ca-540-inst-2025::sec::line-92-individual-shared-responsibility-isr-penalty::b01).
 * Blank with no FTB 3853 or no penalty; the same rule as FTB 3853 line 1.
 */
export const line92IsrPenalty: Form540Line<"line.92_isr_penalty"> = (form, info) =>
  isrPenalty((id) => form[id], info);

/* Line 96, as the form prints it: "If line 92 is more than line 93, subtract line 93 from line 92"; blank otherwise. */
export const line96IsrPenaltyBalance: Form540Line<"line.96_isr_penalty_balance"> = (form) => {
  const penalty = numberOrBlank(form["line.92_isr_penalty"]);
  if (penalty === undefined) return undefined;
  const balance = penalty - atLeast(0, form["line.93_payments_balance"]);
  return balance > 0 ? balance : undefined;
};

export const line93PaymentsBalance: Form540Line<"line.93_payments_balance"> = (form) =>
  atLeast(
    0,
    sum(
      form["line.78_total_payments"],
      form["line.91_use_tax"] === undefined ? 0 : -form["line.91_use_tax"],
    ),
  );

export const line95PaymentsAfterIsrPenalty: Form540Line<"line.95_payments_after_isr_penalty"> = (
  form,
) =>
  atLeast(
    0,
    sum(
      form["line.93_payments_balance"],
      form["line.92_isr_penalty"] === undefined ? 0 : -form["line.92_isr_penalty"],
    ),
  );

export const line97OverpaidTax: Form540Line<"line.97_overpaid_tax"> = (form) => {
  const totalTax = form["line.64_total_tax"];
  if (typeof totalTax !== "number") return undefined;
  return atLeast(0, sum(form["line.95_payments_after_isr_penalty"], -totalTax));
};

export const line99OverpaidTaxAvailable: Form540Line<"line.99_overpaid_tax_available"> = (form) => {
  const overpaid = form["line.97_overpaid_tax"];
  if (typeof overpaid !== "number") return undefined;
  return atLeast(
    0,
    sum(
      overpaid,
      form["line.98_applied_to_2026_estimated_tax"] === undefined
        ? 0
        : -form["line.98_applied_to_2026_estimated_tax"],
    ),
  );
};

export const line100TaxDue: Form540Line<"line.100_tax_due"> = (form) => {
  if (typeof form["line.64_total_tax"] !== "number") return undefined;
  const taxDue = sum(
    form["line.64_total_tax"],
    form["line.95_payments_after_isr_penalty"] === undefined
      ? 0
      : -form["line.95_payments_after_isr_penalty"],
  );
  return taxDue > 0 ? taxDue : undefined;
};

/*
 * Line 111 (ca-540-inst-2025::sec::line-111-amount-you-owe::b01): with no
 * amount on line 99, lines 94 + 96 + 100 + 110; with one, the part of line
 * 110 above line 99 (lines.ts).
 */
export const line111AmountYouOwe: Form540Line<"line.111_amount_you_owe"> = (form) =>
  amountYouOwe({
    line94: numberOrBlank(form["line.94_use_tax_balance"]),
    line96: numberOrBlank(form["line.96_isr_penalty_balance"]),
    line99: numberOrBlank(form["line.99_overpaid_tax_available"]),
    line100: numberOrBlank(form["line.100_tax_due"]),
    line110: numberOrBlank(form["line.110_total_contributions"]),
  });

/*
 * Line 112: "Do not reduce the amount on line 97 or increase the amount on
 * line 100 by any penalty or interest amounts. Enter on line 112 the amount of
 * interest and penalties" (ca-540-inst-2025::sec::interest-and-penalties::b01).
 * The engine knows no filing or payment date, so it figures none: the stated
 * amount the taxpayer pays with the return; blank with none, and "Interest
 * will be charged" by the FTB (::line-112-interest-and-penalties::b01).
 */
export const line112InterestAndPenalties: Form540Line<"line.112_interest_and_late_penalties"> = (
  _,
  info,
) => {
  const stated = roundDollars(info.form540Answers?.interestAndPenalties);
  return stated !== undefined && stated > 0 ? stated : undefined;
};

/*
 * FTB 5805F's penalty: line 16 with a waiver request (its box checked), else
 * line 15 (ca-5805f-face-2025::sec::face-part-ii::b01,
 * ca-5805f-inst-2025::sec::e-waiver-of-the-penalty::b01: "Enter the amount, if
 * any, from line 16"). Undefined when the form owes no penalty or is not filed.
 */
function farmerPenalty(form: Form540Form): number | undefined {
  const waiver = form["form-5805f.0.line.16_waiver_request_checkbox"];
  if (waiver === undefined) return undefined;
  const penalty =
    form[waiver === true ? "form-5805f.0.line.16_waiver_amount" : "form-5805f.0.line.15_penalty"];
  return typeof penalty === "number" && penalty > 0 ? penalty : undefined;
}

// MANUAL EDIT: FTB 5805 line 13, or FTB 5805F's penalty; blank when neither is filed.
export const line113UnderpaymentEstimatedTax: Form540Line<"line.113_underpayment_estimated_tax"> = (
  form,
) => {
  const farmer = farmerPenalty(form);
  if (farmer !== undefined) return farmer;
  const value = form["form-5805.1.part2.line_13"];
  return typeof value === "number" ? value : undefined;
};

/*
 * Line 113's FTB 5805F box: checked whenever the form files, "Even if you do
 * not owe a penalty" (ca-5805f-inst-2025::sec::f-amended-tax-returns::b01).
 */
export const line113Ftb5805FAttached: Form540Line<"line.112_ftb_5805f_attached"> = (_, info) =>
  info.mustFile?.["form-5805f"]?.value === true ? true : undefined;

/*
 * Line 113's FTB 5805 box: "Enter the amount of the penalty on line 113 and
 * check the correct box on line 113. Complete and attach the form if you
 * claim a waiver, use the annualized income installment method ... even if
 * you do not owe a penalty" (ca-540-inst-2025::sec::line-113-underpayment-of-estimated-tax::b03).
 * Checked when FTB 5805 line 13 holds the penalty or a Part I answer is Yes.
 */
export const line113Ftb5805Attached: Form540Line<"line.112_ftb_5805_attached"> = (form) => {
  const yes = [
    "form-5805.0.part1.line_1_waiver_requested",
    "form-5805.0.part1.line_2_annualized_income_method",
    "form-5805.0.part1.line_3_uneven_withholding",
  ].some((fieldId) => form[fieldId] === "yes");
  return typeof form["form-5805.1.part2.line_13"] === "number" || yes ? true : undefined;
};

/*
 * Line 114: "Add line 111, line 112, and line 113"
 * (ca-540-inst-2025::sec::line-114-total-amount-due::b01). Line 111 adds lines
 * 94, 96, 100 and 110, so the penalty balance (line 96) is in the total. With
 * an overpayment on line 99, lines 110, 112 and 113 come out of it first; only
 * the part above line 99 goes on line 114
 * (ca-540-inst-2025::sec::line-115-refund-or-no-amount-due::b01).
 */
export const line114TotalAmountDue: Form540Line<"line.114_total_amount_due"> = (form) => {
  const overpaid = numberOrBlank(form["line.99_overpaid_tax_available"]) ?? 0;
  if (overpaid > 0) {
    const charges = sum(
      form["line.110_total_contributions"],
      form["line.112_interest_and_late_penalties"],
      form["line.113_underpayment_estimated_tax"],
    );
    return charges > overpaid ? charges - overpaid : undefined;
  }
  const due = atLeast(
    0,
    sum(
      form["line.94_use_tax_balance"],
      form["line.96_isr_penalty_balance"],
      form["line.100_tax_due"],
      form["line.110_total_contributions"],
      form["line.112_interest_and_late_penalties"],
      form["line.113_underpayment_estimated_tax"],
    ),
  );
  return due > 0 ? due : undefined;
};

export const line115RefundOrNoAmountDue: Form540Line<"line.115_refund_or_no_amount_due"> = (
  form,
) => {
  const available = form["line.99_overpaid_tax_available"];
  if (typeof available !== "number") return undefined;
  return atLeast(
    0,
    sum(
      available,
      form["line.110_total_contributions"] === undefined
        ? 0
        : -form["line.110_total_contributions"],
      form["line.112_interest_and_late_penalties"] === undefined
        ? 0
        : -form["line.112_interest_and_late_penalties"],
      form["line.113_underpayment_estimated_tax"] === undefined
        ? 0
        : -form["line.113_underpayment_estimated_tax"],
    ),
  );
};
