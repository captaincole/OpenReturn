/*
 * Schedule 3 Part II as line 15 adds it: "Add lines 9 through 12 and 14".
 * Schedule 3 and Form 1040 line 31 ("Amount from Schedule 3, line 15") both
 * call partTwoTotal, so the two lines cannot differ. Lines 10 to 13b and 13d
 * come from the filing info, line 9 from Form 8962 only when that form files,
 * line 13c from Form 3800 only when it has an elective payment, and line 13z
 * from Form 8689 only when it files and from the section 1062 answer: a read of a Schedule 3 field from Form
 * 1040 tripled the evaluation time of every return with a Schedule 3
 * (federal/4136/QUESTIONS.md, doubt 9).
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import { isUnsupported } from "../../lineAmount.js";
import { numberOrBlank, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { addCells, blankForZero } from "../3800/cells.js";
import { form3800RowsOf, partIIIRowOf } from "../3800/form.js";
import { PART_III_ROWS } from "../3800/rows.js";
import { line12From4136 } from "../4136/receivers.js";
import { SCHEDULE_3_LINE_13Z_TEXT, usviCreditOf } from "../8689/results.js";
import type { Schedule3FilingInfo } from "./filingInfo.js";
import { line14Total, type Line } from "./lines.js";

type Accessor = { readonly [fieldId: string]: unknown };

export const NET_PTC_ID = "form-8962.0.line.26_net_ptc";
const EXCESS_ADVANCE_PTC_ID = "form-8962.0.line.27_excess_advance_ptc";

const own = (info: BaseFilingInfo) => info as Schedule3FilingInfo;
const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

/*
 * Line 9: "If the premium tax credit you can claim exceeds your advance credit
 * payments, your net premium tax credit will be shown on Form 8962, line 26.
 * Enter that amount, if any, on line 9" (irs-1040-inst-2025::sec::line-9-3::b02).
 * Blank when Form 8962 does not file, and for 0.
 */
export function line9From8962(form: Accessor, info: BaseFilingInfo): number | undefined {
  if (!files(info, "form-8962")) return undefined;
  const net = numberOrBlank(form[NET_PTC_ID]);
  return net !== undefined && net > 0 ? net : undefined;
}

/* Line 10: the payment with an extension (irs-1040-inst-2025::sec::line-10-4::b01). */
export const line10 = (info: BaseFilingInfo): number | undefined =>
  own(info).schedule3ExtensionPayment;

/* Line 11: the excess social security tax (excessSocialSecurity.ts), or its gap. */
export function line11(info: BaseFilingInfo): Line {
  const gap = own(info).schedule3ExcessSocialSecurityGap;
  return gap !== undefined ? unsupported(gap) : own(info).schedule3ExcessSocialSecurity;
}

/* Line 13a: the K-1 code H tax on undistributed capital gains (resolvePartTwo.ts). */
export const line13a = (info: BaseFilingInfo): number | undefined =>
  own(info).schedule3UndistributedGainsTax;

/*
 * Line 13b: the section 1341 credit (resolvePartTwo.ts); blank while it waits;
 * the gap when the stated method is the Schedule A deduction.
 */
export function line13b(info: BaseFilingInfo): Line {
  const gap = own(info).schedule3ClaimOfRightGap;
  return gap !== undefined ? unsupported(gap) : own(info).schedule3ClaimOfRightCredit;
}

/* Whether the return makes an elective payment election on Form 3800 (Part III column (h)). */
const electivePaymentOnReturn = (info: BaseFilingInfo): boolean =>
  files(info, "form-3800") &&
  own(info).form3800Sources?.current.some((source) => source.credit.electivePayment) === true;

/*
 * Line 13c: "Enter any net elective payment election amount from Form 3800,
 * Part III, line 6, column (j)" (irs-1040-inst-2025::sec::line-13c::b01): line
 * 6 adds column (j) of every Part III row, as Form 3800's own line 6 does
 * (3800/tableBindings.ts). Blank without an elective payment; "waits" while
 * Form 3800's rows wait; Form 3800's gap stays a gap here.
 */
export function line13c(form: Accessor, info: BaseFilingInfo): Line | "waits" {
  if (!electivePaymentOnReturn(info)) return undefined;
  const rows = form3800RowsOf(form, own(info));
  if (rows === undefined) return "waits";
  return blankForZero(addCells(...PART_III_ROWS.map((row) => partIIIRowOf(rows, row.line)?.j)));
}

/* Line 13d: the deferred part of a 2025 triggered net 965 tax liability (resolvePartTwo.ts); blank with none. */
export function line13d(info: BaseFilingInfo): Line {
  const gap = own(info).schedule3DeferredSection965Gap;
  return gap === undefined ? own(info).schedule3DeferredSection965 : unsupported(gap);
}

const SECTION_960C_GAP =
  "Form 5471 files: an increase in limitation under section 960(c) that is more than the U.S. income tax of Form 1116 Part III line 20 is a refundable credit on line 13z (irs-1040-inst-2025::sec::line-13z::b01), and Form 1116 line 22 is not figured.";

/* Line 13z's words for the section 1062 deferral (virgin-islands-enter-form-8689-and::b01). */
export const FARMLAND_LINE_13Z_TEXT = "1062NL";

/* The 1062NL part of line 13z (resolvePartTwo.ts); Form 2210 adds it on its own line 3. */
export const line13zFarmland = (info: BaseFilingInfo): number | undefined =>
  own(info).schedule3FarmlandTaxDeferred;

type Line13zItems = { usvi: number | undefined; farmland: number | undefined };

/*
 * Line 13z's items: Form 8689's credit, "Enter 'Form 8689' and the amount
 * paid" (irs-1040-inst-2025::sec::virgin-islands-enter-form-8689-and::b01;
 * federal/8689/results.ts), and 75% of a section 1062 applicable net tax
 * liability, "Identify as '1062NL'" (same block). The section 960(c) credit,
 * an excess of Form 1116 line 22 over line 20 (line-13z::b01), is a gap while
 * Form 1116 line 22 is one. "waits" while Form 8689 line 41 waits.
 */
function line13zItems(form: Accessor, info: BaseFilingInfo): Line13zItems | Unsupported | "waits" {
  if (files(info, "form-1116") && own(info).foreignTax?.line22Gap !== undefined) {
    return unsupported(SECTION_960C_GAP);
  }
  const credit = usviCreditOf(form, info);
  if (credit === undefined) return "waits";
  const usvi = credit !== "none" && credit > 0 ? credit : undefined;
  return { usvi, farmland: line13zFarmland(info) };
}

/* Line 13z: the items added; blank without one, and for 0. */
export function line13z(form: Accessor, info: BaseFilingInfo): Line | "waits" {
  const items = line13zItems(form, info);
  if (items === "waits" || isUnsupported(items)) return items;
  return sumOrBlank(items.usvi, items.farmland);
}

/* Line 13z's words: each item's own, in the order of the instructions. */
export function line13zText(
  form: Accessor,
  info: BaseFilingInfo,
): string | Unsupported | undefined {
  const items = line13zItems(form, info);
  if (items === "waits") return undefined;
  if (isUnsupported(items)) return items;
  const words = [
    items.usvi === undefined ? undefined : SCHEDULE_3_LINE_13Z_TEXT,
    items.farmland === undefined ? undefined : FARMLAND_LINE_13Z_TEXT,
  ].filter((word): word is string => word !== undefined);
  return words.length > 0 ? words.join("; ") : undefined;
}

/* Line 14: "Add lines 13a through 13z" (lines.ts); "waits" while a line waits. */
export function line14(form: Accessor, info: BaseFilingInfo): Line | "waits" {
  const electivePayment = line13c(form, info);
  const otherPayments = line13z(form, info);
  if (
    electivePayment === "waits" ||
    otherPayments === "waits" ||
    own(info).schedule3ClaimOfRightWaits === true ||
    own(info).schedule3DeferredSection965Waits === true
  ) {
    return "waits";
  }
  return line14Total([line13a(info), line13b(info), electivePayment, line13d(info), otherPayments]);
}

/* True while Form 8962 files and neither line 26 (net PTC or 0) nor line 27 (excess APTC) is figured. */
function form8962Waits(form: Accessor, info: BaseFilingInfo): boolean {
  if (!files(info, "form-8962")) return false;
  return (
    numberOrBlank(form[NET_PTC_ID]) === undefined &&
    numberOrBlank(form[EXCESS_ADVANCE_PTC_ID]) === undefined
  );
}

/*
 * A line that files and is still blank while it waits: Form 4136 line 17
 * waiting for a registration number, a line 13 amount (line14), or Form 8962
 * with neither line 26 nor line 27 figured. Line 15 waits with it rather than
 * add the other lines alone.
 */
function partTwoWaits(form: Accessor, info: BaseFilingInfo, own14: Line | "waits"): boolean {
  const fuel = line12From4136(info);
  if (fuel !== undefined && fuel.value === undefined) return true;
  if (own14 === "waits") return true;
  return form8962Waits(form, info);
}

/*
 * True while Form 1040 line 31 is waiting: Schedule 3 Part II waits, or Form
 * 8962 files with neither line 26 nor line 27 figured yet (so Schedule 3 may
 * still file for a net PTC). Form 1040 lines 32–33 wait with it instead of
 * counting line 31 as 0.
 */
export function line31Waits(form: Accessor, info: BaseFilingInfo): boolean {
  if (files(info, "schedule-3")) return partTwoWaits(form, info, line14(form, info));
  return form8962Waits(form, info);
}

/*
 * Line 15. A gap on line 11, 12 or 14 is a gap here; blank when every line is
 * blank or one waits.
 */
export function partTwoTotal(form: Accessor, info: BaseFilingInfo): Line {
  const own14 = line14(form, info);
  const lines: Line[] = [
    line9From8962(form, info),
    line10(info),
    line11(info),
    line12From4136(info)?.value,
    own14 === "waits" ? undefined : own14,
  ];
  const gap = lines.find((line) => typeof line === "object");
  if (gap !== undefined) return gap;
  return partTwoWaits(form, info, own14) ? undefined : sumOrBlank(...lines);
}
