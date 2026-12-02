/*
 * Schedule 3 Part II, lines 13b and 14: pure arithmetic on whole dollars, no
 * facts and no forms. The bindings and Form 1040 line 31 read these through
 * partTwo.ts.
 */

import { atLeast, roundDollars, sumOrBlank } from "../../money.js";
import type { Unsupported } from "../../types.js";

/*
 * "If the amount you repaid was more than $3,000, you can deduct the
 * repayment ... However, you can choose to take a credit for the year of
 * repayment" (irs-pub-525-2025::sec::other-income::b44). At $3,000 or less
 * there is neither a credit nor, after 2017, a deduction (::b43).
 */
export const CLAIM_OF_RIGHT_THRESHOLD = 3000;

/* Whether the repayment can take the section 1341 credit at all: more than $3,000. */
export const repaymentTakesCredit = (repaid: number): boolean => repaid > CLAIM_OF_RIGHT_THRESHOLD;

/*
 * Line 13b, Pub. 525 Method 2 step 3: "Subtract the tax in (2) from the tax
 * shown on your return for the earlier year. This is the credit"
 * (irs-pub-525-2025::sec::other-income::b45). Never below 0: a refigured tax
 * above the tax shown is no credit.
 */
export function claimOfRightCredit(
  earlierYearTax: number,
  earlierYearTaxRefigured: number,
): number {
  return atLeast(0, roundDollars(earlierYearTax) - roundDollars(earlierYearTaxRefigured));
}

export type Line = number | Unsupported | undefined;

const isGap = (line: Line): line is Unsupported => typeof line === "object";

/*
 * Line 14: "Add lines 13a through 13z" (irs-1040s3-face-2025::sec::face-part-ii::b01).
 * A gap on any line is the gap here; blank when no line holds an amount, and
 * for a total of 0 (a total prints only when a line feeds it).
 */
export function line14Total(lines: ReadonlyArray<Line>): Line {
  const gap = lines.find(isGap);
  if (gap !== undefined) return gap;
  const total = sumOrBlank(...lines);
  return total === 0 ? undefined : total;
}
