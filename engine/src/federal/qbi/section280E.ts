/*
 * The W-2 wages of a business subject to IRC 280E, for Form 8995-A line 4.
 * "W-2 wages are properly allocable to QBI if the associated wage expense is
 * taken into account in computing QBI" (cfr-26-2025::sec::s1.199a-2::b-4;
 * the same words in irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b21).
 * IRC 280E disallows the wages the business deducts on Schedule C Part II
 * (usc-26-2025::sec::s280e::text), so they are not taken into account; wages
 * in cost of goods sold (Part III line 37) are.
 *
 * DECISION (2026-12-10, by the author, qbi-1): a business subject to IRC 280E
 * has no W-2 wages for the limit when Part III has no cost of labor; with a
 * cost of labor, its QBI is a gap.
 * - Form 8995-A line 4 asks for the W-2 wages "from the trade or business"
 *   (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b21), and the
 *   business fact states the wages it paid (w2WagesPaid).
 * - The regulation and the same block keep only wages whose expense is taken
 *   into account in QBI (above).
 * The engine follows the second text, the narrower rule. No fact says which
 * W-2 wages are in line 37, so that case is a gap rather than a guess.
 * Example: $150,000 of wages deducted on Part II give line 4 $0, not $150,000;
 * above the threshold the deduction falls from $75,000 to $0 (nalesean).
 */

import type { BusinessFactValue } from "../../facts/index.js";
import { deniedBy280E } from "../schedule-c/subjectTo280E.js";

export const SECTION_280E_WAGES_GAP =
  "The business is subject to IRC 280E and has a cost of labor in Schedule C Part III: only the W-2 wages in its cost of goods sold count for Form 8995-A line 4 (cfr-26-2025::sec::s1.199a-2::b-4), and no fact says how much of line 37 is W-2 wages.";

/* Line 4's W-2 wages, and a gap when they cannot be split; the stated wages for every other business. */
export function qbiWages(business: BusinessFactValue): { wages?: number; gap?: string } {
  if (!deniedBy280E(business)) return { wages: business.w2WagesPaid };
  const labor = business.sellsGoods === true ? (business.costOfGoodsSold?.costOfLabor ?? 0) : 0;
  if (labor > 0 && (business.w2WagesPaid ?? 0) > 0) return { gap: SECTION_280E_WAGES_GAP };
  return { wages: 0 };
}
