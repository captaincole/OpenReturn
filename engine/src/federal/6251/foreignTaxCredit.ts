/*
 * MANUAL EDIT: Form 6251 lines 8, 9 and 10 with the regular foreign tax credit
 * (Schedule 3 line 1) computed. Read by full field id.
 */

import { atLeast, numberOrBlank, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import { claimsByElection, foreignTaxCredit } from "../1116/credit.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import { isGap } from "../1116/lines.js";
import { negativeReportingYearTax } from "../8978/receivers.js";
import { scheduleJRefigure } from "../schedule-j/form.js";
import { partIGap, type AmtInfo } from "./adjustments.js";
import { amtForeignTaxCreditOf } from "./amtForeignTaxCredit.js";
import { partIIIGap } from "./partIII.js";

type Accessor = { readonly [fieldId: string]: unknown };
type Value = number | Unsupported | undefined;

const LINE_7 = "form-6251.0.line.7_tax_on_line_6";
const LINE_10 = "form-6251.0.line.10_regular_tax_less_credits";

/*
 * Line 10 (irs-6251-inst-2025::sec::line-10::b01–b02): Form 1040 line 16 (less
 * any Form 4972 tax) and Schedule 2 line 1z, minus Schedule 3 line 1, and minus
 * "any negative amount reported on Form 8978, line 14 (treated as a positive
 * number)" (federal/8978/receivers.ts). With Schedule J, line 16 is refigured
 * "without using Schedule J" (::line-10::b02; schedule-j/form.ts). A gap in
 * Schedule 3 line 1, in Form 8978 or in that refigured tax is a gap here.
 */
export function line10Of(form: Accessor, info: Form1116FilingInfo): Value {
  const reported = numberOrBlank(form["form-1040.line.16"]);
  if (reported === undefined) return undefined;
  const refigure = scheduleJRefigure(form, info);
  if (refigure === undefined || typeof refigure === "object") return refigure;
  const line16 = reported + refigure;
  const credit = foreignTaxCredit(form, info);
  if (isGap(credit)) return credit;
  const partnerReduction = negativeReportingYearTax(info);
  if (typeof partnerReduction !== "number") return partnerReduction;
  const form4972Tax = info.mustFile?.["form-4972"]?.value === true ? info.form4972Tax : 0;
  const tax = sum(
    line16,
    -sum(form4972Tax),
    form["schedule-2.0.line.1z_total_lines_1a_through_1y"],
  );
  return atLeast(0, tax - sum(credit) - partnerReduction);
}

/*
 * Line 8, the AMT foreign tax credit (line-8-alternative-minimum-tax-foreign-tax::b01, b02):
 * blank when line 10 is at least line 7, or with no foreign tax credit. With
 * the election it is the Schedule 3 line 1 amount. With Form 1116 it is line 35
 * of the AMT Forms 1116 (amtForeignTaxCredit.ts).
 */
export function line8Of(form: Accessor, info: Form1116FilingInfo): Value {
  const line7 = numberOrBlank(form[LINE_7]);
  const line10 = numberOrBlank(form[LINE_10]);
  if (line7 === undefined || line10 === undefined || line10 >= line7) return undefined;
  const credit = foreignTaxCredit(form, info);
  if (credit === undefined || isGap(credit)) return credit;
  if (claimsByElection(info)) return credit;
  return amtForeignTaxCreditOf(form, info as AmtInfo);
}

/*
 * Line 8 is blank only because it waits: line 7 is more than line 10 and the
 * regular credit is a number (or waits), so line 8 will hold a credit.
 */
function line8Waits(form: Accessor, info: Form1116FilingInfo, line8: Value): boolean {
  if (line8 !== undefined) return false;
  const line7 = numberOrBlank(form[LINE_7]);
  const line10 = numberOrBlank(form[LINE_10]);
  if (line7 === undefined || line10 === undefined || line10 >= line7) return false;
  const credit = foreignTaxCredit(form, info);
  return typeof credit === "number" || info.foreignTax?.taxesWaiting === true;
}

/* Line 9: line 7 minus line 8; a gap in line 8 is a gap here, and a line 8 that waits keeps it blank. */
export function line9Of(form: Accessor, info: Form1116FilingInfo): Value {
  const line7 = numberOrBlank(form[LINE_7]);
  if (line7 === undefined) return undefined;
  const line8 = line8Of(form, info);
  if (isGap(line8)) return line8;
  return line8Waits(form, info, line8) ? undefined : line7 - sum(line8);
}

/* Line 11: a zero line 9 enters -0-; else line 9 minus line 10, at least 0. */
export function line11Of(form: Accessor, info: Form1116FilingInfo): Value {
  const line9 = line9Of(form, info);
  if (line9 === 0) return 0;
  if (isGap(line9) || line9 === undefined) return line9;
  const line10 = line10Of(form, info);
  if (isGap(line10)) return line10;
  return line10 === undefined ? undefined : atLeast(0, line9 - line10);
}

/*
 * A gap in Part I (adjustments.ts) or in Part III's worksheets (partIII.ts):
 * line 7 and every line after it cannot be figured.
 */
export function figureGap(form: Accessor, info: AmtInfo): Unsupported | undefined {
  return partIGap(info) ?? partIIIGap(form, info);
}

/*
 * Line 11 when it is a gap, else undefined. A gap reads as blank through the
 * accessor, so Schedule 2 lines 2 and 3 and Form 1040 lines 17 and 18 ask here:
 * a missing AMT foreign tax credit, or a Part I or Part III line the engine
 * cannot figure, must not drop the AMT from the total tax
 * (irs-6251-inst-2025::sec::line-8-alternative-minimum-tax-foreign-tax::b01).
 * The readers pass their own filing info; it is the whole return's at run time,
 * so it holds the fields Form 6251 reads.
 */
export function amtGap(form: Accessor, info: Form1116FilingInfo): Unsupported | undefined {
  if (info.mustFile?.["form-6251"]?.value !== true) return undefined;
  const early = figureGap(form, info as AmtInfo);
  if (early) return early;
  const line11 = line11Of(form, info);
  return isGap(line11) ? line11 : undefined;
}
