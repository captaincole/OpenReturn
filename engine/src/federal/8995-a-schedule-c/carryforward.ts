/*
 * Line 2, "Qualified business net (loss) carryforward from prior years"
 * (irs-8995a-inst-2025::sec::line-2::b01): "the amount reported in the prior
 * year on Schedule C (Form 8995-A), line 6, or if the simplified worksheet was
 * previously used, Form 8995, line 16 ... This also includes the QBI portion of
 * losses or deductions suspended from use in calculating taxable income in the
 * year generated that are included in taxable income in the current year."
 *
 * The engine adds the stated carryforward and each K-1's carried qualified
 * loss allowed this year (QbiBusiness.priorYearQbiLoss): "the qualified portion
 * of the loss or deduction allowed under each provision is treated as a
 * qualified net loss carryforward from a separate trade or business"
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b18, ::b19).
 * Every line that adds line 2 shares its gaps.
 */

import { unsupported, type Unsupported } from "../../types.js";
import { needsScheduleA, partIBusinesses } from "../8995-a/lines.js";
import type { QbiBusiness, QbiFilingInfo } from "../qbi/filingInfo.js";
import { qbiGapOf } from "../qbi/lines.js";

type Read = Record<string, unknown>;
type Info = Pick<
  QbiFilingInfo,
  "filingStatus" | "mustFile" | "form461" | "qbiBusinesses" | "rentalProperties"
>;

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
 * Current QBI matters only for Part I. An unknown carried loss matters even
 * for a business that Part I leaves out this year.
 */
export function carryforwardGap(form: Read, info: Info): Unsupported | undefined {
  const businesses = partIBusinesses(form, info);
  if (!businesses) return undefined;
  if (businesses.some((business) => rentalWithSuspendedLoss(info, business))) {
    return unsupported(RENTAL_CARRIED_LOSS_GAP);
  }
  const omitted = (info.qbiBusinesses ?? []).filter(
    (business) => business.kind === "passThrough" && !businesses.includes(business),
  );
  const gap =
    qbiGapOf(businesses) ??
    omitted.find((business) => business.priorYearQbiLossGap)?.priorYearQbiLossGap;
  if (gap) return unsupported(gap);
  /*
   * Form 461 applies after the other limits, including releases from prior
   * years (irs-461-inst-2025::sec::ordering-rules::b01, ::b02). Its excess
   * enters QBI only when deducted as an NOL (cfr-26-2025::sec::s1.199a-3::b-1-v).
   */
  const overlap = omitted.find(
    (business) =>
      hasCarriedLoss(business) &&
      info.form461?.businessLosses?.some((loss) => loss.key === business.factKey),
  );
  if (overlap && info.mustFile?.["form-461"]?.value === true) {
    const excess = form["form-461.0.line.16_excess_business_loss"];
    if (typeof excess === "number" && excess < 0) {
      return unsupported(
        `${overlap.name}: Form 461 limits business losses this year. Schedule C (Form 8995-A) cannot determine how much of this K-1's carried qualified loss remains deductible.`,
      );
    }
  }
  const sstb = businesses.some(
    (business) => hasCarriedLoss(business) && needsScheduleA(form, info, business),
  );
  return sstb ? unsupported(SSTB_CARRIED_LOSS_GAP) : undefined;
}

/*
 * Each K-1's carried qualified loss allowed this year, unrounded. A specified
 * service business keeps the percentage from the year the loss arose, even
 * above this year's range (cfr-26-2025::sec::s1.199a-3::b-1-iv-C-2 and
 * ::b-1-iv-D-cont-p3, Example 2). Line 2 therefore reads all businesses.
 */
export function carriedQbiLosses(info: Info): number[] {
  return (info.qbiBusinesses ?? [])
    .filter(hasCarriedLoss)
    .map((business) => business.priorYearQbiLoss ?? 0);
}
