/*
 * A QEF's distributions beyond the year's inclusions (Form 8621 line 8):
 * "the distribution is first treated as a distribution out of the earnings and
 * profits of the QEF accumulated during the year. If the total amount
 * distributed (line 8b) exceeds the amount included in income (line 8a), the
 * excess is treated as distributed out of the most recently accumulated
 * earnings and profits. This amount is not taxable to you if you can
 * satisfactorily demonstrate that the excess was previously included ... If
 * the excess has not been previously included ..., then the excess is subject
 * to tax according to the rules of section 301(c)"
 * (irs-8621-inst-2025::sec::line-8::b01–b02; usc-26-2025::sec::s1293::c).
 */

import type { PficQefAmounts } from "../../facts/index.js";
import { atLeast, roundDollars } from "../../money.js";
import type { PartIIILines } from "./lines.js";
import type { QefTotals } from "./qef.js";

const NOT_STATED =
  "The QEF's distributions pass the year's inclusions (lines 6c and 7c), and the fact does not state how much of the excess was included in income before (previouslyIncludedDistributions): that part is not taxed again, the rest is taxed under section 301(c).";

/*
 * The part of the distributions neither in this year's inclusions nor shown
 * to be included before, in U.S. dollars, or why it cannot be figured.
 */
export function qefNotIncluded(
  totals: QefTotals,
  lines: PartIIILines,
  amounts: PficQefAmounts,
): number | string {
  const distributed = roundDollars(totals.distributions ?? 0);
  const beyondInclusions = atLeast(0, distributed - (lines.line6c + lines.line7c));
  if (beyondInclusions === 0) return 0;
  const before = amounts.previouslyIncludedDistributions;
  if (before === undefined) return NOT_STATED;
  return atLeast(0, beyondInclusions - roundDollars(before));
}
