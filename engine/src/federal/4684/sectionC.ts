/*
 * Form 4684 Section C, Part I (lines 40–51): the theft loss deduction of a
 * Ponzi-type investment scheme under the safe harbor of Revenue Procedure
 * 2009-20. Pure arithmetic of one scheme's fact.
 */

import type { PonziTheftFactValue } from "../../facts/index.js";
import { atLeast, roundDollars } from "../../money.js";

/* Line 46: "Enter 0.95 (95%) if you have no potential third-party recovery. Enter 0.75 (75%) if you have potential third-party recovery" (irs-4684-face-2025::sec::face-part-i-2::b01). */
export const NO_THIRD_PARTY_RECOVERY_FACTOR = 0.95;
export const THIRD_PARTY_RECOVERY_FACTOR = 0.75;

export interface SectionCLines {
  line40: number;
  line41: number;
  line42: number;
  line43: number;
  line44: number;
  line45: number;
  line46: number;
  line47: number;
  line48: number;
  line49: number;
  line50: number;
  line51: number;
}

export function recoveryFactor(scheme: PonziTheftFactValue): number {
  return scheme.pursuesThirdPartyRecovery
    ? THIRD_PARTY_RECOVERY_FACTOR
    : NO_THIRD_PARTY_RECOVERY_FACTOR;
}

/*
 * DECISION (2026-11-29, by the author, 4684-2): the form face prints line 45 as
 * "Subtract line 44 from line 43. This is your total qualified investment"
 * (irs-4684-face-2025::sec::face-part-i-2::b01), with no floor. The
 * instructions call it "the amount of your investment that is eligible for a
 * deduction" (irs-4684-inst-2025::sec::line-45::b01), and Rev. Proc. 2009-20
 * section 4.06 defines the qualified investment as "the excess, if any". The
 * engine follows the instructions and the revenue procedure: line 45 is not
 * less than zero, because a negative line 51 would enter line 28 as a theft
 * gain that no theft made. Line 51 is not less than zero either: a recovery
 * larger than line 47 leaves no deduction (QUESTIONS.md, "Two texts conflict", item 1).
 */
export function sectionCLines(scheme: PonziTheftFactValue): SectionCLines {
  const line40 = roundDollars(scheme.initialInvestment);
  const line41 = roundDollars(scheme.subsequentInvestments);
  const line42 = roundDollars(scheme.incomeReportedPriorYears);
  const line43 = line40 + line41 + line42;
  const line44 = roundDollars(scheme.withdrawals);
  const line45 = atLeast(0, line43 - line44);
  const line46 = recoveryFactor(scheme);
  const line47 = roundDollars(line45 * line46);
  const line48 = roundDollars(scheme.actualRecovery);
  const line49 = roundDollars(scheme.potentialInsuranceRecovery);
  const line50 = line48 + line49;
  const line51 = atLeast(0, line47 - line50);
  return {
    line40,
    line41,
    line42,
    line43,
    line44,
    line45,
    line46,
    line47,
    line48,
    line49,
    line50,
    line51,
  };
}

/* Line 46's two boxes: the whole number ("0") and the two decimals ("95" or "75"). */
export function recoveryFactorBoxes(factor: number): { whole: string; decimal: string } {
  return { whole: "0", decimal: factor === THIRD_PARTY_RECOVERY_FACTOR ? "75" : "95" };
}
