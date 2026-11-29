/*
 * What Form 8689 sends to the U.S. return. "Add line 41 and line 46 of Form
 * 8689 and include the amount in the total on the 'Other refundable credits'
 * line on Schedule 3 (Form 1040)" (irs-8689-form-2025::sec::line-46::b01), and
 * Schedule 3 line 13z: "Also use line 13z to report the amount of U.S. tax
 * allocable to the U.S. Virgin Islands. Enter 'Form 8689' and the amount paid"
 * (irs-1040-inst-2025::sec::line-13z::b01, ::virgin-islands-enter-form-8689-and).
 * Schedule 3 lines 13z, 14 and 15 and Form 1040 line 31 read it here.
 *
 * DECISION (2026-11-28, by the author, 8689-1): the credit is lines 41 and 46
 * on Schedule 3 line 13z. Text A, the form's instructions: "Add line 41 and
 * line 46 of Form 8689 and include the amount in the total on the 'Other
 * refundable credits' line on Schedule 3 (Form 1040)"
 * (irs-8689-form-2025::sec::line-46::b01), with the form's lines 41 and 46.
 * Text B, Pub. 570 (2025), chapter 3, Form 8689 (not in the corpus;
 * irs.gov/publications/p570): "To receive credit on your U.S. return for taxes
 * paid to the USVI, include the amounts from Form 8689, lines 40 and 45, in
 * the total on Form 1040 or 1040-SR, line 33". The engine follows Text A: a
 * form's own instructions decide, the Form 1040 instructions say the same, and
 * line 33 holds no item of its own (it adds lines 25d, 26 and 32).
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import { numberOrBlank, sum } from "../../money.js";

type Accessor = { readonly [fieldId: string]: unknown };

export const FORM_8689_LINE_41_ID = "form-8689.0.line.41_smaller_of_36_or_40";
export const FORM_8689_LINE_46_ID = "form-8689.0.line.46_amount_to_pay_with_return";
/* Schedule 3 line 13z's words for this credit. */
export const SCHEDULE_3_LINE_13Z_TEXT = "Form 8689";

export const files8689 = (info: BaseFilingInfo): boolean =>
  info.mustFile?.["form-8689"]?.value === true;

/*
 * Lines 41 and 46: "none" without the form, undefined while line 41 waits
 * (or is a gap), else the amount.
 */
export function usviCreditOf(form: Accessor, info: BaseFilingInfo): number | undefined | "none" {
  if (!files8689(info)) return "none";
  const line41 = numberOrBlank(form[FORM_8689_LINE_41_ID]);
  if (line41 === undefined) return undefined;
  return sum(line41, form[FORM_8689_LINE_46_ID]);
}
