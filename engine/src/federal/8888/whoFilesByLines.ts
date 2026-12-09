/*
 * Form 8888's `filesWhenItsLines` (spec.ts; the mechanism is filesWhenItsLines.ts
 * at the engine's root). "Use Form 8888 if you want us to directly deposit your
 * refund (or part of it) to either two or three accounts"
 * (irs-8888-form-2025::sec::general-instructions::b01), and line 5 equals the
 * refund on Form 1040 line 35a (::line-5::b01). A return with two or three
 * refund accounts and no Form 8379 (resolveInfo.ts, form8888MayFile) therefore
 * files when line 35a holds a refund above 0, when line 35a is a gap (or blank
 * behind one), or while line 35a waits and Form 8888 asks an answer of its own
 * (e.g. an invalid routing number). It does not file when line 35a settles with
 * no refund: $0 on line 35a, no overpayment (line 33 <= line 24), or the entire
 * overpayment applied to 2026 estimated tax (line 36 holds the amount and line
 * 35a is blank). Form 8888 changes neither line 35a nor line 36.
 */

import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import type { DerivationResult } from "../../types.js";
import type { Form8888FilingInfo } from "./filingInfo.js";

const REFUND_FIELD = "form-1040.line.35a";
const APPLIED_FIELD = "form-1040.line.36";
const TOTAL_PAYMENTS_FIELD = "form-1040.line.33";
const TOTAL_TAX_FIELD = "form-1040.line.24";

const isGap = (result: DerivationResult<unknown> | undefined): boolean =>
  result !== undefined && !result.ok && (result.unsupported === true || !!result.behindGap);

const amountOf = (result: DerivationResult<unknown> | undefined): number | undefined =>
  result?.ok && typeof result.value === "number" ? result.value : undefined;

/*
 * Line 35a is blank for good (no refund) when total payments do not exceed
 * total tax (no overpayment on line 34), or when line 36 took the whole
 * overpayment (refund.ts leaves line 35a blank alongside a numeric line 36).
 */
function settledWithNoRefund(lines: LineLookup): boolean {
  const paid = amountOf(lines(TOTAL_PAYMENTS_FIELD));
  const tax = amountOf(lines(TOTAL_TAX_FIELD));
  if (paid !== undefined && tax !== undefined && paid <= tax) return true;
  return amountOf(lines(APPLIED_FIELD)) !== undefined;
}

export function form8888LinesVerdict(lines: LineLookup, info: Form8888FilingInfo): LinesVerdict {
  if (info.form8888MayFile !== true) return "does_not_file";
  const refund = lines(REFUND_FIELD);
  if (refund === undefined) return "does_not_file";
  if (isGap(refund)) return "gap";
  if (!refund.ok) return settledWithNoRefund(lines) ? "does_not_file" : "waits";
  return typeof refund.value === "number" && refund.value > 0 ? "files" : "does_not_file";
}
