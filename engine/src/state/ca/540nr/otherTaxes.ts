/* Form 540NR other taxes: lines 71 to 74. */

import { isUnsupported, sumOfSentParts, type PartAmount } from "../../../lineAmount.js";
import { numberOrBlank, sum, sumOrBlank } from "../../../money.js";
import { competesRecaptureWaits } from "../3531/creditUsed.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import type { Form3835FilingInfo } from "../3835/filingInfo.js";
import { line63TaxAfterCredits } from "./credits.js";
import type { Form540NRFilingInfo } from "./filingInfo.js";
import { gapFor, type Form540NRForm, type Form540NRLine } from "./form540NRBinding.js";
import { behavioralHealthServicesTax } from "./lines.js";
import {
  nonresidentInstallmentInterest,
  nonresidentNqdcTax,
  nonresidentResidentialLotInterest,
} from "./otherTaxAnswers.js";

const SCHEDULE_P_540NR = "schedule-p-540nr";
const ADJUSTED_AMT = "schedule-p-540nr.2.part3.25_adjusted_amt_col_c";

/*
 * Line 71: the alternative minimum tax from Schedule P (540NR)
 * (ca-540nr-booklet-2025::sec::line-71-alternative-minimum-tax-amt::b01):
 * Part III line 25, "Enter the balance from line 24, column (c) here and on
 * Form 540NR, line 71", which is Part II line 45 less the Section C credits;
 * line 45 at zero or less is "-0- here and on Form 540NR, line 71" (the
 * Schedule P (540NR) form). Blank when the schedule does not file. While Part
 * I waits on FTB 3526, which the engine figures for Form 540 only, the line
 * carries that gap.
 */
export const line71AlternativeMinimumTax: Form540NRLine<"2.line.71_alternative_minimum_tax"> = (
  form,
  info,
) => {
  if (info.mustFile?.[SCHEDULE_P_540NR]?.value !== true) return undefined;
  return numberOrBlank(form[ADJUSTED_AMT]) ?? gapFor(info, "form-3526");
};

/*
 * Line 72: 1% of California taxable income (line 35) over $1,000,000
 * (ca-540nr-booklet-2025::sec::line-72-behavioral-health-services-tax::b01),
 * plus FTB 5870A Part III, which is a gap when needed. Blank under the floor.
 */
export const line72BehavioralHealthServicesTax: Form540NRLine<
  "2.line.72_behavioral_health_services_tax"
> = (form, info) => {
  const gap = gapFor(info, "form-5870a");
  if (gap) return gap;
  const californiaIncome = form["1.line.35_ca_taxable_income"];
  return typeof californiaIncome === "number"
    ? behavioralHealthServicesTax(californiaIncome)
    : undefined;
};

/* The parts of line 73 beyond the forms figured for Form 540 only. */
function otherTaxParts(form: Form540NRForm, info: Form540NRFilingInfo): PartAmount[] {
  const recapture = sumOrBlank(
    form["form-3554.0.line.27_credit_recapture"],
    form["form-3835.0.line.7_credit_recapture"],
    form["form-3531.0.line.10b_previously_used_recaptured_credit"],
  );
  const nqdc = nonresidentNqdcTax(info.form540NROtherTaxes);
  const deferredTaxInterest = nonresidentInstallmentInterest(info.form540NROtherTaxes);
  // IRC Section 453 interest (ca-3805e-inst-2025::sec::how-to-report-the-interest::b01: "Form 540NR, line 73").
  const lotInterest = nonresidentResidentialLotInterest(info.form540NROtherTaxes);
  return [recapture ?? "none", nqdc, deferredTaxInterest, lotInterest];
}

/*
 * Line 73: the other taxes and credit recapture the line lists
 * (ca-540nr-booklet-2025::sec::line-73-other-taxes-and-credit-recapture::b01, ::b02).
 * FTB 3805P and FTB 3540 (its Part II recapture) are figured for Form 540
 * only: a named gap when needed. NQDC: "Income received under IRC Section
 * 409A is subject to an additional 5% tax plus interest", and "If you owe
 * interest on deferred tax from installment obligations, include the
 * additional tax": Form 540's rules on the California amounts
 * (otherTaxAnswers.ts; law audit 540nr-F34, F35). Credit recapture: FTB 3554
 * line 27 (::b02 lists FTB 3554; law audit 540nr-F36), FTB 3835 line 7
 * (ca-3835-inst-2025::sec::line-7-credit-recapture::b02 names "Form 540NR ...
 * line 73"), and FTB 3531 line 10b ("Form 540NR ... line 73",
 * ca-3531-inst-2025::sec::line-10b-amount-of-previously-used-recaptured-credit::b01).
 * A part that waits makes the line wait; blank when no part has an amount.
 */
export const line73OtherTaxes: Form540NRLine<"2.line.73_other_taxes_credit_recapture"> = (
  form,
  info,
) => gapFor(info, "form-3805p", "form-3540") ?? sumOfSentParts(...otherTaxParts(form, info));

const OTHER_TAX_FORMS = ["form-5870a", "form-3805p", "form-3540"];

/* FTB 3835 files with a recapture event whose answers are not complete: the total waits for it. */
const historicRehabRecaptureWaits = (info: Form540NRFilingInfo) =>
  info.mustFile?.["form-3835"]?.value === true &&
  (info as Form3835FilingInfo).historicRehab?.recaptureWaits === true;

/* FTB 3554 files with its recapture (line 27) not stated yet: the total waits for it. */
const newEmploymentRecaptureWaits = (info: Form540NRFilingInfo) =>
  info.mustFile?.["form-3554"]?.value === true &&
  (info as Form3554FilingInfo).form3554?.recapture === undefined;

/* A part of line 73 waits: line 73 is blank, and the total waits, never reads it as $0. */
const otherTaxesWait = (form: Form540NRForm, info: Form540NRFilingInfo) =>
  historicRehabRecaptureWaits(info) ||
  competesRecaptureWaits(info) ||
  newEmploymentRecaptureWaits(info) ||
  otherTaxParts(form, info).includes(undefined);

// Line 74: "Add line 63, line 71, line 72, and line 73. This is your total tax" (the form).
export const line74TotalTax: Form540NRLine<"2.line.74_total_tax"> = (form, info) => {
  const gap = gapFor(info, ...OTHER_TAX_FORMS);
  if (gap) return gap;
  if (otherTaxesWait(form, info)) return undefined;
  // Line 63 as figured: the accessor reads its gap (a credit form, lines 62 and 63) as blank.
  const tax = line63TaxAfterCredits(form, info);
  if (isUnsupported(tax)) return tax;
  if (typeof tax !== "number") return undefined;
  // With Schedule P (540NR) filed, line 71 always holds an amount: no total without it.
  const amt = form["2.line.71_alternative_minimum_tax"];
  const filesScheduleP = info.mustFile?.[SCHEDULE_P_540NR]?.value === true;
  if (filesScheduleP && typeof amt !== "number") return gapFor(info, "form-3526");
  return sum(
    tax,
    form["2.line.71_alternative_minimum_tax"],
    form["2.line.72_behavioral_health_services_tax"],
    form["2.line.73_other_taxes_credit_recapture"],
  );
};
