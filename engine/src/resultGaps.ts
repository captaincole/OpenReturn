/*
 * Why the engine could not figure the return's result: the tax, the payments,
 * and the refund or the amount owed of each main form that files. An engine
 * gap names no key to ask for, so it is not a pending input, but a return
 * without a result is not ready to file (pendingInputs.ts).
 *
 * A gap keeps the return from being ready only when it leaves a result line
 * blank. Most returns hold gaps that do not: a No box the PDF cannot check, an
 * earlier year's tax figured again on Form 1116 Schedule C, an expense line of
 * Form 2441 when there is no tax for the credit to reduce.
 */

import { gapOf } from "./gapsOnRead.js";
import type { BaseFormField, EvaluatedForm, GapRoot } from "./types.js";

/* An amount on every return the engine figured, 0 included. */
const TAX_AND_PAYMENTS = new Set([
  "form-1040.line.24",
  "form-1040.line.33",
  "form-540.line.64_total_tax",
  "form-540.line.95_payments_after_isr_penalty",
  "form-540nr.2.line.74_total_tax",
  "form-540nr.2.line.92_payments_after_isr_penalty",
  "form-540-2ez.1.line.21_tax_after_credits",
  "form-540-2ez.2.line.30_payments_after_isr_penalty",
]);

/* One of the two is blank on most figured returns, so only a gap counts here. */
const REFUND_AND_OWED = new Set([
  "form-1040.line.35a",
  "form-1040.line.37",
  "form-540.line.115_refund_or_no_amount_due",
  "form-540.line.114_total_amount_due",
  "form-540nr.4.line.125_refund_or_no_amount_due",
  "form-540nr.4.line.124_total_amount_due",
  "form-540-2ez.3.line.36_refund_or_no_amount_due",
  "form-540-2ez.3.line.35_amount_you_owe",
]);

const gapAt = ({ fieldId, result }: BaseFormField) => gapOf(result, fieldId);

function isUnfiguredResult(field: BaseFormField): boolean {
  if (TAX_AND_PAYMENTS.has(field.fieldId)) return !field.result.ok;
  return REFUND_AND_OWED.has(field.fieldId) && gapAt(field) !== undefined;
}

/*
 * One gap gives its reason on several lines, and the reason of a total joins
 * those of its rows: a reason that another one holds is not told again.
 */
function toldOnce(gaps: GapRoot[]): GapRoot[] {
  const byReason = [...new Map(gaps.map((gap) => [gap.reason, gap])).values()];
  return byReason.filter(
    ({ reason }) =>
      !byReason.some((other) => other.reason !== reason && other.reason.includes(reason)),
  );
}

/*
 * Empty when the engine figured the result. Else every gap a line is blank
 * behind, not only the one the result names: a line names the first gap it
 * read, and a second one behind it is no less missing.
 */
export function resultGaps(forms: ReadonlyMap<string, EvaluatedForm<BaseFormField>>): GapRoot[] {
  const fields = [...forms.values()].flatMap((form) => form.fields);
  const unfigured = fields.filter(isUnfiguredResult);
  const gaps = unfigured.flatMap((field) => gapAt(field) ?? []);
  // No line should be blank with nothing to ask and no gap; the return still has no result.
  if (gaps.length === 0) {
    return unfigured.map(({ fieldId, label }) => ({
      fieldId,
      reason: `${label}: blank, and nothing recorded says why.`,
    }));
  }
  const behind = fields.flatMap(({ result }) => (!result.ok && result.behindGap) || []);
  return toldOnce([...gaps, ...behind]);
}
