/* Form 540 other taxes: lines 61 to 64. */

import { valueOrGap } from "../../../defineForm.js";
import { sumOfSentParts } from "../../../lineAmount.js";
import { roundDollars, sum, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { competesRecaptureWaits } from "../3531/creditUsed.js";
import { creditRecaptureWaits } from "../3540/recapture.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import type { Form3805pFilingInfo } from "../3805p/filingInfo.js";
import { form3805pTax } from "../3805p/taxTotal.js";
import type { Form3835FilingInfo } from "../3835/filingInfo.js";
import { isGap } from "../schedule-p/gaps.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Form, Form540Line } from "./form540Binding.js";
import { installmentInterest, nqdcTax, residentialLotInterest } from "./otherTaxAnswers.js";

/* Line 62: taxable income over this amount is taxed at this rate (2025). */
const BEHAVIORAL_HEALTH_TAX_FLOOR = 1_000_000;
const BEHAVIORAL_HEALTH_TAX_RATE = 0.01;

/*
 * MANUAL EDIT: Schedule P (540) Part II line 26: "If more than zero, enter
 * here and on Form 540, line 61 ... (Exception: If you have carryover credit
 * for solar energy or commercial solar energy, first enter the result on Side
 * 4, Part III, Section C, line 23 or 24)", and Part III line 25: "Adjusted
 * AMT. Enter the balance from line 24, column (c) here and on Form 540, line
 * 61" (the form; ca-540-inst-2025::sec::line-61-alternative-minimum-tax-amt::b01).
 * Line 25 is line 26 less the Section C credits, so it is line 26 when there
 * are none. Blank when the schedule is not completed or owes nothing.
 */
const ADJUSTED_AMT = "schedule-p.3.part3.25_adjusted_amt_col_c";

export const line61AlternativeMinimumTax: Form540Line<"line.61_alternative_minimum_tax"> = (
  form,
) => {
  // A gap on the schedule is this line's gap, not a blank (law audit schedule-p-F5).
  const amt = valueOrGap(form, ADJUSTED_AMT);
  if (isGap(amt)) return amt;
  return typeof amt === "number" && amt > 0 ? amt : undefined;
};

/*
 * MANUAL EDIT: ca-540-inst-2025::sec::line-62-behavioral-health-services-tax::b01:
 * 1% of taxable income over $1,000,000, whole dollars.
 */
function currentBehavioralHealthTax(form: Form540Form): number | undefined {
  const taxable = form["line.19_taxable_income"];
  if (typeof taxable !== "number" || taxable <= BEHAVIORAL_HEALTH_TAX_FLOOR) return undefined;
  return roundDollars((taxable - BEHAVIORAL_HEALTH_TAX_FLOOR) * BEHAVIORAL_HEALTH_TAX_RATE);
}

const files5870A = (info: Form540FilingInfo) => info.mustFile?.["form-5870a"]?.value === true;

/*
 * FTB 5870A Part III line 6: "Enter the amount from line 6 on Form 540, line
 * 62 ... You may need to add this figure to the BHST computed for the current
 * taxable year" (ca-5870a-inst-2025::sec::section-a-2::b01, ::section-b-2::b01).
 * The amount, the gap, "waits", or undefined when Part III is not completed.
 */
function trustBehavioralHealthTax(
  info: Form540FilingInfo,
): number | Unsupported | "waits" | undefined {
  if (!files5870A(info)) return undefined;
  const carried = info.form5870ABehavioralHealthTax;
  if (carried === undefined || carried === "waits") return carried;
  return "gap" in carried ? unsupported(carried.gap) : carried.amount;
}

/* MANUAL EDIT: line 62: this year's tax plus FTB 5870A Part III; blank while the form's part waits. */
export const line62BehavioralHealthServicesTax: Form540Line<
  "line.62_behavioral_health_services_tax"
> = (form, info) => {
  const current = currentBehavioralHealthTax(form);
  const trusts = trustBehavioralHealthTax(info);
  if (trusts === undefined) return current;
  if (trusts === "waits") return undefined;
  if (typeof trusts !== "number") return trusts;
  return sumOrBlank(current, trusts || undefined);
};

/*
 * MANUAL EDIT: ca-540-inst-2025::sec::line-63-other-taxes-and-credit-recapture::b01:
 * the additional tax on early distributions from form FTB 3805P (its lines
 * 4, 8, 10b and 11), the 5% NQDC tax plus its stated interest, IRC
 * Section 453A interest, and IRC Section 453 interest on a timeshare or
 * residential lot (otherTaxAnswers.ts; ca-3805e-inst-2025::sec::how-to-report-the-interest::b01). Credit recapture: FTB 3554 line 27, "Form 540, line 63"
 * (ca-3554-booklet-2025::sec::part-iii-credit-recapture::b01; ::b02 lists FTB
 * 3554), FTB 3835 line 7, "If you are required to recapture the SHRTC,
 * enter the total on ... Form 540, California Resident Income Tax Return,
 * line 63" (ca-3835-inst-2025::sec::line-7-credit-recapture::b02), FTB 3531
 * line 10b, "FTB 3531 ... Enter only the recaptured amount used" (::b02;
 * ca-3531-inst-2025::sec::line-10b-amount-of-previously-used-recaptured-credit::b01), and FTB
 * 3540 Part II column (c) (::b02;
 * ca-3540-inst-2025::sec::specific-column-instructions-2::b01). The other
 * credit recaptures have no facts. Blank when no form has an amount.
 */
export const line63OtherTaxesCreditRecapture: Form540Line<
  "line.63_other_taxes_credit_recapture"
> = (form, info) => {
  /*
   * MANUAL EDIT: FTB 3805P's lines 4, 8, 10b and 11, "include this amount in
   * the total on Form 540, line 63" (ca-3805p-face-2025::sec::face-part-i::b01).
   * The accessor reads a gap as blank, so line 63 asks FTB 3805P for its tax:
   * a part it cannot figure is a gap here, and a part that waits makes line 63
   * wait, not a 0 (sumOfSentParts).
   */
  const earlyDistributions = form3805pTax(info as Form3805pFilingInfo);
  const recapture = sumOrBlank(
    form["form-3554.0.line.27_credit_recapture"],
    form["form-3835.0.line.7_credit_recapture"],
    form["form-3531.0.line.10b_previously_used_recaptured_credit"],
  );
  const ftb3540Recapture = sumOrBlank(
    form["form-3540.0.line.2a_fwhc_recapture_amount_col_c"],
    form["form-3540.0.line.2b_environmental_recapture_amount_col_c"],
  );
  const nqdc = nqdcTax(info.form540OtherTaxes);
  const deferredTaxInterest = installmentInterest(info.form540OtherTaxes);
  const lotInterest = residentialLotInterest(info.form540OtherTaxes);
  return sumOfSentParts(
    earlyDistributions,
    recapture ?? "none",
    creditRecaptureWaits(info) ? undefined : (ftb3540Recapture ?? "none"),
    nqdc,
    deferredTaxInterest,
    lotInterest,
  );
};

/* FTB 3835 files with a recapture event whose answers are not complete: line 63 waits for it. */
const historicRehabRecaptureWaits = (info: Form540FilingInfo) =>
  info.mustFile?.["form-3835"]?.value === true &&
  (info as Form3835FilingInfo).historicRehab?.recaptureWaits === true;

export const line64TotalTax: Form540Line<"line.64_total_tax"> = (form, info) => {
  /*
   * MANUAL EDIT: FTB 3805P files but its tax is still unknown (an
   * undetermined taxable amount, or two spouses who need two forms):
   * the total waits, because sum() would read the blank line 63 as 0.
   * A gap on line 63 reads as blank here, so it waits too.
   */
  const earlyTaxUnknown =
    info.mustFile?.["form-3805p"]?.value === true &&
    form["line.63_other_taxes_credit_recapture"] === undefined;
  // Schedule P completed with its AMT still unknown (Part I line 7 waiting): the same.
  const amtUnknown =
    info.mustFile?.["schedule-p"]?.value === true && form[ADJUSTED_AMT] === undefined;
  // MANUAL EDIT: FTB 5870A Part III files with its tax still unknown (a wait or a gap): the same.
  const trusts = trustBehavioralHealthTax(info);
  const trustTaxUnknown = trusts === "waits" || typeof trusts === "object";
  // FTB 3554 files with its recapture (line 27) not stated yet: the same.
  const recaptureUnknown =
    info.mustFile?.["form-3554"]?.value === true &&
    (info as Form3554FilingInfo).form3554?.recapture === undefined;
  if (earlyTaxUnknown || amtUnknown || trustTaxUnknown || recaptureUnknown) return undefined;
  // FTB 3835 or FTB 3531 files with a recapture whose answers are not complete: the same.
  if (historicRehabRecaptureWaits(info) || competesRecaptureWaits(info)) return undefined;
  // MANUAL EDIT: an FTB 3540 recapture stated with an answer still missing: the same.
  if (creditRecaptureWaits(info)) return undefined;
  // The NQDC tax and the section 453(l)(3) interest wait for their stated interest: the same.
  if (nqdcTax(info.form540OtherTaxes) === undefined) return undefined;
  if (residentialLotInterest(info.form540OtherTaxes) === undefined) return undefined;
  if (typeof form["line.48_tax_after_credits"] !== "number") return undefined;
  return sum(
    form["line.48_tax_after_credits"],
    form["line.61_alternative_minimum_tax"],
    form["line.62_behavioral_health_services_tax"],
    form["line.63_other_taxes_credit_recapture"],
  );
};
