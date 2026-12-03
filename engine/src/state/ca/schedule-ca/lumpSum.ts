/*
 * Line 5b, column B: the lump-sum distribution that Schedule G-1 taxes. The
 * schedule's tax "is added to the regular tax figured on your other income"
 * (ca-540-sched-g1-inst-2025::sec::a-purpose::b01), so the part it taxes leaves
 * California income. Federal AGI holds it on Form 1040 line 5b when Form 4972
 * does not file (irs-4972-form-2025::sec::how-to-report-the-distribution::b01).
 * The Schedule CA instructions do not name this adjustment (QUESTIONS.md of
 * Schedule G-1).
 */

import { assumedNone, unsupported } from "../../../types.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";

/* The line's other adjustments (railroad Tier 2 benefits, the three-year rule) are not modeled. */
export const LINE_5B_SUBTRACTIONS_GAP =
  "CA pension/annuity subtraction adjustments (Tier 2 railroad retirement benefits, pre-1987 three-year rule) require RRB-1099-R and specialized pension scenario data not yet ingested.";

const FEDERAL_4972 = unsupported(
  "Federal Form 4972 also files, so federal AGI already leaves out part of the lump-sum distribution. The engine does not figure the California subtraction for this case yet.",
);

export function line5bSubtractions(_: unknown, info: ScheduleCaFilingInfo) {
  const subtraction = info.scheduleG1CaSubtraction;
  // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts).
  if (subtraction === undefined) return assumedNone(LINE_5B_SUBTRACTIONS_GAP);
  if (typeof subtraction !== "number") return subtraction;
  if (info.mustFile?.["form-4972"]?.value === true) return FEDERAL_4972;
  return subtraction > 0 ? subtraction : assumedNone(LINE_5B_SUBTRACTIONS_GAP);
}
