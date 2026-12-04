/*
 * Form 1310's `filesWhenItsLines` (spec.ts; the mechanism is filesWhenItsLines.ts
 * at the engine's root). A claim on line C is the statement of a person "claiming
 * refund for the decedent's estate" (irs-1310-form-2025::sec::face-part-i::b01),
 * attached to the return that claims it (irs-1040-inst-2025::sec::deposit-refund-into-multiple::b03):
 * it files only with a refund on Form 1040 line 35a. While line 35a waits the
 * form waits with it (it files when it asks an answer of its own), and a gap on
 * line 35a files it, so neither is read as no refund. Lines A and B do not need
 * a refund on this return; the resolver files them. Form 1310 changes no line of
 * Form 1040, so line 35a is the same with the form or without it.
 */

import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import type { Form1310FilingInfo } from "./filingInfo.js";

const REFUND_FIELD = "form-1040.line.35a";

export function form1310LinesVerdict(lines: LineLookup, info: Form1310FilingInfo): LinesVerdict {
  if (!(info.form1310Copies ?? []).some((copy) => copy.line === "C")) return "does_not_file";
  const refund = lines(REFUND_FIELD);
  if (refund === undefined) return "does_not_file";
  if (!refund.ok) return refund.unsupported ? "gap" : "waits";
  return typeof refund.value === "number" && refund.value > 0 ? "files" : "does_not_file";
}
