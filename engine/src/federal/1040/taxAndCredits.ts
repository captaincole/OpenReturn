/* Form 1040 Tax and Credits: lines 16 to 24. */

import type { FormAccessor } from "../../defineForm.js";
import { isUnsupported, type LineAmount, sumWhenAllKnown } from "../../lineAmount.js";
import { atLeast, formatDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { otherTaxesGap } from "../4563/receivers.js";
import { amtGap } from "../6251/foreignTaxCredit.js";
import { form8621Amount } from "../8621/totals.js";
import { form8962RepaymentWaits } from "../8962/results.js";
import { form8978Tax, line16BoxEntry } from "../8978/receivers.js";
import { otherTaxesWait } from "../schedule-2/waits.js";
import { filesScheduleJ, scheduleJTax } from "../schedule-j/form.js";
import { section962Figures, section962Tax } from "../section962Tax.js";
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
 * It also takes the "Tax with respect to a section 962 election ... reduced
 * by the amount of any foreign tax credits claimed on Form 1118"
 * (irs-1040-inst-2025::sec::line-16::b01): 0 without the election
 * (federal/section962Tax.ts). Its inclusions are not in line 15, so the tax
 * on line 15 is the tax on the other income. The engine writes no statement.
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
  const electionTax = section962Tax(info); // box 3, "962" (federal/section962Tax.ts)
  const recaptureTax = educationCreditRecaptureTax(info); // box 3, "ECR"
  const triggeredTax = triggered965Tax(info); // box 3, "965INC" (federal/965-a/triggered.ts)

  return sumWhenAllKnown(
    taxOnIncome,
    childsTax,
    lumpSumTax,
    fundTax,
    partnerTax,
    electionTax,
    recaptureTax,
    triggeredTax,
  );
}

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
 * fund's. The Form 8978 part is in federal/8978/receivers.ts. A fund's
 * Election B deferred tax (Form 8621 line 9c) is subtracted on line 24, and
 * the engine does not figure it: the gap starts here, so lines 16 to 24
 * never print a total tax without it.
 */
function section1291Tax(info: Form1040FilingInfo): LineAmount {
  const totals = info.form8621Totals;
  if (totals === undefined) return 0;
  if (totals.gap !== undefined) return unsupported(totals.gap);
  if (totals.electionBGap !== undefined) return unsupported(totals.electionBGap);
  return totals.amounts.section1291Tax;
}

const SECTION_1291_TAX = "1291TAX";
const EDUCATION_CREDIT_RECAPTURE = "ECR";
const SECTION_962_ELECTION = "962";
const SECTION_965_TRIGGERED = "965INC";

/*
 * MANUAL EDIT: line 16 also takes a section 965(i) triggered liability: "check
 * box 3 and enter the amount of the triggered deferred net 965 tax liability
 * and enter “965INC” on the line next to that box"
 * (irs-1040-inst-2025::sec::single-1::b02; federal/965-a/triggered.ts). 0 with
 * none; blank while a triggered line waits; a gap when Form 965-A's Parts I
 * and IV differ.
 */
function triggered965Tax(info: Form1040FilingInfo): LineAmount {
  const triggered = info.section965Triggered;
  if (triggered === undefined) return 0;
  return typeof triggered.tax === "string" ? unsupported(triggered.tax) : triggered.tax;
}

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
 * The "962" entry: with the election it prints with its amount, 0 included,
 * because the inclusions leave Schedule 1 lines 8n and 8o and the box tells
 * where their tax went (irs-1040-inst-2025::sec::line-8o::b01; QUESTIONS.md).
 */
function electionEntry(info: Form1040FilingInfo): string | undefined | Unsupported | "waits" {
  const figures = section962Figures(info);
  if (figures === undefined || figures === "waits" || isUnsupported(figures)) return figures;
  return `${SECTION_962_ELECTION} ${formatDollars(figures.tax)}`;
}

/*
 * The box 3 entries on line 16: the section 1291 tax (Form 8621), the Form
 * 8978 tax, an education credit recapture, the section 962 tax and a triggered
 * section 965(i) liability, each with
 * its amount. No entry: box 3 is blank. "waits" while an amount waits.
 */
function box3Entries(info: Form1040FilingInfo): string[] | Unsupported | "waits" {
  const gap = info.form8621Totals?.gap;
  if (gap !== undefined) return unsupported(gap);
  const fund = form8621Amount(info.form8621Totals, (amounts) => amounts.section1291Tax);
  const partner = line16BoxEntry(info);
  if (typeof partner === "object") return partner;
  const election = electionEntry(info);
  if (election === "waits" || isUnsupported(election)) return election;
  const recapture = educationCreditRecapture(info);
  const triggered = triggered965Tax(info);
  if (triggered === undefined) return "waits";
  if (isUnsupported(triggered)) return triggered;
  return [
    fund === undefined ? undefined : `${SECTION_1291_TAX} ${formatDollars(fund)}`,
    partner,
    recapture > 0 ? `${EDUCATION_CREDIT_RECAPTURE} ${formatDollars(recapture)}` : undefined,
    election,
    triggered > 0 ? `${SECTION_965_TRIGGERED} ${formatDollars(triggered)}` : undefined,
  ].filter((entry): entry is string => entry !== undefined);
}

/*
 * MANUAL EDIT: line 16 box 3 for the Form 8621 tax: "Check box 3 and enter the
 * amount of the tax and '1291TAX' in the space next to that box"; for Form
 * 8978: "Check box 3 and enter the amount of the liability and 'Form 8978' in
 * the space next to that box" (irs-1040-inst-2025::sec::line-16::b02); for an
 * education credit, "ECR", for a section 962 election, "962" (::b01), and for
 * a section 965(i) triggering event, "965INC" (::single-1::b02). The
 * entries share the space. Blank when the return has none of these taxes.
 */
export const line16FromOtherForm = (_: unknown, info: Form1040FilingInfo) => {
  const entries = box3Entries(info);
  if (entries === "waits") return undefined;
  if (!Array.isArray(entries)) return entries;
  return entries.length > 0 ? true : undefined;
};

export const line16OtherFormNumber = (_: unknown, info: Form1040FilingInfo) => {
  const entries = box3Entries(info);
  if (entries === "waits") return undefined;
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
    : (amtGap(form, info) ??
      (form8962RepaymentWaits(form, info) ? undefined : sum(form["line.16"], form["line.17"])));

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
 * Blank while a Schedule 2 line waits (Schedule H's line 26, line 14, 15 or
 * 17h; schedule-2/waits.ts): Schedule 2 line 21 is blank then, and sum() would
 * count it as 0. A gap with line 23's.
 */
export const line24 = (form: Form, info: Form1040FilingInfo) =>
  otherTaxesGap(info) ??
  (form["line.22"] === undefined || otherTaxesWait(form, info)
    ? undefined
    : sum(form["line.22"], form["line.23"]));
