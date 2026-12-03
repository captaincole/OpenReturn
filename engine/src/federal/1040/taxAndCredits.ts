/* Form 1040 Tax and Credits: lines 16 to 24. */

import type { FormAccessor } from "../../defineForm.js";
import { type LineAmount, sumWhenAllKnown } from "../../lineAmount.js";
import { atLeast, formatDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { otherTaxesGap } from "../4563/receivers.js";
import { amtGap } from "../6251/foreignTaxCredit.js";
import { form8621Amount } from "../8621/totals.js";
import { form8978Tax, line16BoxEntry } from "../8978/receivers.js";
import { householdEmploymentTaxesWait } from "../schedule-h/results.js";
import { filesScheduleJ, scheduleJTax } from "../schedule-j/form.js";
import { hasSection962Election, SECTION_962_TAX_REASON } from "../section962.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import { form8814Tax } from "./form8814Lines.js";
import { taxWithoutScheduleJ } from "./taxOnIncome.js";
import type { Form1040 } from "./types.js";

type Form = FormAccessor<Form1040>;

/*
 * MANUAL EDIT: line 16 uses the QDCG worksheet, or the Schedule D Tax
 * Worksheet when Schedule D line 19 has an amount, or the Foreign Earned
 * Income Tax Worksheet with Form 2555 (taxOnIncome.ts). With no preferential
 * income the QDCG worksheet gives the tax-table answer. A child who files
 * Form 8615 enters its line 18 instead (irs-8615-inst-2025::sec::line-18::b01).
 * With Schedule J, the tax on taxable income is its line 23 ("Also include
 * this amount on Form 1040 ... line 16", irs-1040sj-face-2025, line 23).
 */
export function line16(form: Form, info: Form1040FilingInfo) {
  if (!info.filingStatus) return undefined;
  const taxable = form["line.15"];
  /*
   * A line 15 that is blank (or blank behind a gap) leaves the tax on income
   * blank; a gap in another part still names itself here (sumWhenAllKnown).
   */
  const taxOnIncome =
    typeof taxable !== "number"
      ? undefined
      : filesScheduleJ(info)
        ? scheduleJTax(form, info)
        : taxWithoutScheduleJ(form, info, taxable);
  const childsTax = form8814Tax(info); // box 1
  const lumpSumTax = form4972Tax(info); // box 2
  const fundTax = section1291Tax(info); // box 3, Form 8621
  const partnerTax = form8978Tax(info); // box 3, Form 8978
  const electionTax = section962Tax(info); // box 3, "962"
  const recaptureTax = educationCreditRecaptureTax(info); // box 3, "ECR"

  return sumWhenAllKnown(
    taxOnIncome,
    childsTax,
    lumpSumTax,
    fundTax,
    partnerTax,
    electionTax,
    recaptureTax,
  );
}

/*
 * MANUAL EDIT: line 16 also takes the "Tax with respect to a section 962
 * election ... reduced by the amount of any foreign tax credits claimed on Form
 * 1118 ... Check box 3 and enter the amount and “962” in the space next to
 * that box. Attach a statement showing how you figured the tax"
 * (irs-1040-inst-2025::sec::line-16::b01). 0 without the election; the engine
 * does not compute the tax, so with it the part is a gap (federal/section962.ts).
 */
const section962Tax = (info: Form1040FilingInfo): LineAmount =>
  hasSection962Election(info) ? unsupported(SECTION_962_TAX_REASON) : 0;

const form4972Files = (info: Form1040FilingInfo) => info.mustFile?.["form-4972"]?.value === true;

/*
 * MANUAL EDIT: line 16 adds the tax from Form 4972 and checks box 2
 * (irs-1040-inst-2025::sec::line-16::b01). Each spouse's form adds: "combine the
 * tax, and include the combined tax in the total on Form 1040 ... line 16"
 * (irs-4972-form-2025::sec::specific-instructions::b01). Blank while the
 * form's tax waits for an answer.
 */
function form4972Tax(info: Form1040FilingInfo): LineAmount {
  if (!form4972Files(info)) return 0;
  if (info.form4972TaxGap) return unsupported(info.form4972TaxGap);
  return info.form4972Tax;
}

// MANUAL EDIT: line 16 box 2, "Tax from Form 4972 ... Check the appropriate box" (::line-16::b01).
export const line16FromForm4972 = (_: unknown, info: Form1040FilingInfo) =>
  form4972Files(info) && (info.form4972Tax ?? 0) > 0 ? true : undefined;

/*
 * MANUAL EDIT: line 16 also takes "Any tax from Form 8621, line 16e, relating
 * to a section 1291 fund" (irs-1040-inst-2025::sec::line-16::b01), every
 * fund's. The Form 8978 part is in federal/8978/receivers.ts.
 */
function section1291Tax(info: Form1040FilingInfo): LineAmount {
  const totals = info.form8621Totals;
  if (totals === undefined) return 0;
  if (totals.gap !== undefined) return unsupported(totals.gap);
  return totals.amounts.section1291Tax;
}

const SECTION_1291_TAX = "1291TAX";
const EDUCATION_CREDIT_RECAPTURE = "ECR";

/*
 * MANUAL EDIT: line 16 also takes the "Recapture of an education credit ...
 * Check box 3 and enter the amount and “ECR” in the space next to that box"
 * (irs-1040-inst-2025::sec::line-16::b01): the stated amount
 * (federal_return.education_credit_recapture), the tax the earlier year's
 * refigured credit adds (irs-pub-970-2025::sec::adjustments-to-qualified-education::b06).
 * 0 with none; it waits while a Form 1098-T shows a refund of an earlier year's
 * tuition and the amount is not stated (answers.ts).
 */
const educationCreditRecapture = (info: Form1040FilingInfo): number =>
  info.form1040Answers?.educationCreditRecapture ?? 0;

const educationCreditRecaptureTax = (info: Form1040FilingInfo): LineAmount =>
  info.form1040Answers?.priorYearTuitionRefund === true &&
  info.form1040Answers.educationCreditRecapture === undefined
    ? undefined
    : educationCreditRecapture(info);

/*
 * The box 3 entries on line 16: the section 1291 tax (Form 8621), the Form
 * 8978 tax and an education credit recapture, each with its amount; the
 * section 962 tax is a gap. No entry: box 3 is blank.
 */
function box3Entries(info: Form1040FilingInfo): string[] | Unsupported {
  if (hasSection962Election(info)) return unsupported(SECTION_962_TAX_REASON);
  const gap = info.form8621Totals?.gap;
  if (gap !== undefined) return unsupported(gap);
  const fund = form8621Amount(info.form8621Totals, (amounts) => amounts.section1291Tax);
  const partner = line16BoxEntry(info);
  if (typeof partner === "object") return partner;
  const recapture = educationCreditRecapture(info);
  return [
    fund === undefined ? undefined : `${SECTION_1291_TAX} ${formatDollars(fund)}`,
    partner,
    recapture > 0 ? `${EDUCATION_CREDIT_RECAPTURE} ${formatDollars(recapture)}` : undefined,
  ].filter((entry): entry is string => entry !== undefined);
}

/*
 * MANUAL EDIT: line 16 box 3 for the Form 8621 tax: "Check box 3 and enter the
 * amount of the tax and '1291TAX' in the space next to that box"; for Form
 * 8978: "Check box 3 and enter the amount of the liability and 'Form 8978' in
 * the space next to that box" (irs-1040-inst-2025::sec::line-16::b02); for an
 * education credit, "ECR" (::b01). The entries share the space. Blank when the
 * return has none of these taxes.
 */
export const line16FromOtherForm = (_: unknown, info: Form1040FilingInfo) => {
  const entries = box3Entries(info);
  if (!Array.isArray(entries)) return entries;
  return entries.length > 0 ? true : undefined;
};

export const line16OtherFormNumber = (_: unknown, info: Form1040FilingInfo) => {
  const entries = box3Entries(info);
  if (!Array.isArray(entries)) return entries;
  return entries.length > 0 ? entries.join("; ") : undefined;
};

/*
 * MANUAL EDIT: line 17 = Schedule 2 line 3 (AMT + excess APTC); blank when Schedule 2 is not filed.
 * A gap in the AMT (Form 6251 line 11) is a gap here and on line 18, so the
 * total tax never prints without it.
 */
export function line17(form: Form, info: Form1040FilingInfo) {
  const value = form["schedule-2.0.line.3_total_lines_1z_and_2"];
  return typeof value === "number" ? value : amtGap(form, info);
}

export const line18 = (form: Form, info: Form1040FilingInfo) =>
  form["line.16"] === undefined
    ? undefined
    : (amtGap(form, info) ?? sum(form["line.16"], form["line.17"]));

// MANUAL EDIT: line 19 = Schedule 8812 line 14; blank when Schedule 8812 is not filed.
export function line19(form: Form) {
  const value = form["schedule-8812.0.line.14_child_tax_credit_and_other_dependents"];
  return typeof value === "number" ? value : undefined;
}

export function line20(form: Form) {
  const value = form["schedule-3.0.line.8"];
  return typeof value === "number" ? value : undefined;
}

export const line21 = (form: Form) =>
  form["line.19"] === undefined && form["line.20"] === undefined
    ? undefined
    : sum(form["line.19"], form["line.20"]);

export const line22 = (form: Form) =>
  form["line.18"] === undefined
    ? undefined
    : atLeast(0, sum(form["line.18"], form["line.21"] === undefined ? 0 : -form["line.21"]));

/*
 * MANUAL EDIT: line 23 = Schedule 2 line 21 (other taxes); blank when Schedule 2 is not filed.
 * Form 4563's gaps on Schedule 2 lines 4 and 11 are gaps here (federal/4563/receivers.ts).
 */
export function line23(form: Form, info: Form1040FilingInfo) {
  const gap = otherTaxesGap(info);
  if (gap) return gap;
  const value = form["schedule-2.1.line.21_total_other_taxes"];
  return typeof value === "number" ? value : undefined;
}

/*
 * Blank while Schedule H's line 26 waits: Schedule 2 line 21 is blank then,
 * and sum() would count it as 0. A gap with line 23's.
 */
export const line24 = (form: Form, info: Form1040FilingInfo) =>
  otherTaxesGap(info) ??
  (form["line.22"] === undefined || householdEmploymentTaxesWait(form)
    ? undefined
    : sum(form["line.22"], form["line.23"]));
