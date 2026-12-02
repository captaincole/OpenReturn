/*
 * Line 2, "Qualified business net (loss) carryforward from prior years"
 * (irs-8995a-inst-2025::sec::line-2::b01): "the amount reported in the prior
 * year on Schedule C (Form 8995-A), line 6, or if the simplified worksheet was
 * previously used, Form 8995, line 16 ... This also includes the QBI portion of
 * losses or deductions suspended from use in calculating taxable income in the
 * year generated that are included in taxable income in the current year."
 *
 * The engine adds the stated carryforward and each K-1's carried qualified basis
 * loss allowed this year (QbiBusiness.priorYearQbiLoss): "the qualified portion
 * of the loss or deduction allowed under each provision is treated as a
 * qualified net loss carryforward from a separate trade or business"
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b18, ::b19). Three
 * cases are gaps: the line needs a part the engine does not figure, and every line that adds
 * line 2 (lines 3, 5 and 6, columns (b) and (c), Form 8995-A line 2) shows the gap.
 */

import { unsupported, type Unsupported } from "../../types.js";
import { needsScheduleA, partIBusinesses } from "../8995-a/lines.js";
import type { QbiBusiness, QbiFilingInfo } from "../qbi/filingInfo.js";

type Read = Record<string, unknown>;
type Info = Pick<QbiFilingInfo, "filingStatus" | "mustFile" | "qbiBusinesses" | "rentalProperties">;

/*
 * A QBI rental's loss suspended by Form 8582 in an earlier year: the QBI part of
 * what is allowed this year comes from the QBI Loss Tracking Worksheet
 * (irs-8995a-inst-2025::sec::specific-instructions-2::b01), which needs each
 * year's suspended QBI. Its QBI waits already (qbi/lines.ts rentalQbi).
 */
export const RENTAL_CARRIED_LOSS_GAP =
  "A QBI rental has a loss suspended in an earlier year: the QBI part of the loss allowed this year goes on Schedule C (Form 8995-A) line 2 through the QBI Loss Tracking Worksheet, which is not modeled.";

/*
 * A specified service business in the phase-in range takes its column (a) from
 * Schedule A (Form 8995-A) line 11, and Schedule A's line 2 is a gap for a K-1
 * with a carried loss (8995-a-schedule-a: PRIOR_YEAR_LOSS_GAP). Line 2 would take
 * the carried part whole (carriedQbiLosses), but the rows it nets against wait.
 */
export const SSTB_CARRIED_LOSS_GAP =
  "A specified service business in the phase-in range has a K-1 loss carried from an earlier year, and Schedule A (Form 8995-A) has no rule that leaves that loss out of its line 2 (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b19).";

const hasCarriedLoss = (business: QbiBusiness) => (business.priorYearQbiLoss ?? 0) > 0;

function rentalWithSuspendedLoss(info: Info, business: QbiBusiness): boolean {
  if (business.kind !== "rental") return false;
  const property = info.rentalProperties?.find((entry) => entry.factKey === business.factKey);
  return (property?.value.priorYearUnallowedLoss ?? 0) > 0;
}

/*
 * Why line 2 cannot be figured, or undefined. A K-1 whose QBI is a gap leaves its
 * carried qualified loss unknown too (a passive or at-risk carryover, a loss the
 * limits cannot route): its gap is line 2's.
 */
export function carryforwardGap(form: Read, info: Info): Unsupported | undefined {
  const businesses = partIBusinesses(form, info) ?? [];
  if (businesses.some((business) => rentalWithSuspendedLoss(info, business))) {
    return unsupported(RENTAL_CARRIED_LOSS_GAP);
  }
  const k1Gap = businesses.find((business) => business.kind === "passThrough" && business.qbiGap);
  if (k1Gap?.qbiGap) return unsupported(k1Gap.qbiGap);
  const sstb = businesses.some(
    (business) => hasCarriedLoss(business) && needsScheduleA(form, info, business),
  );
  return sstb ? unsupported(SSTB_CARRIED_LOSS_GAP) : undefined;
}

/*
 * Each K-1's carried qualified loss allowed this year, unrounded. It is the
 * qualified part as stated (k1Holding carriedQualifiedBusinessLoss), and goes on
 * line 2 whole, a specified service business's too: "Any qualified loss or
 * deduction from an SSTB allowed in calculating taxable income isn't included
 * on the Schedule A (Form 8995-A) as the applicable percentage was previously
 * determined" (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b19).
 */
export function carriedQbiLosses(form: Read, info: Info): number[] {
  return (partIBusinesses(form, info) ?? [])
    .filter(hasCarriedLoss)
    .map((business) => business.priorYearQbiLoss ?? 0);
}
