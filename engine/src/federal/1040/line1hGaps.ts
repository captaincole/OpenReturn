/*
 * Line 1h items the engine does not compute (irs-1040-inst-2025::sec::line-1h::b01,
 * b02, b03): a corrective distribution with code P or B (correctiveWithoutRule),
 * and a code 8 corrective distribution next to W-2 deferrals over the limit
 * (line1hDeferrals). The excess deferrals are in excessDeferrals.ts, the
 * disability pensions in disabilityPensions.ts; strike benefits have no fact.
 */

import {
  hasDistributionCode,
  isCorrectiveDistribution,
  parseRetirementDistributionFact,
  type RetirementDistributionFactValue,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { excessDeferrals } from "./excessDeferrals.js";

/*
 * Code P is taxable in a prior year (an amended return), and code B with 8 is a
 * designated Roth excess, already in W-2 box 1 (line-1h::b01): neither has a
 * 2025 line 1h amount the engine figures. Code 8 alone is line 1h's.
 */
function correctiveWithoutRule(row: RetirementDistributionFactValue): boolean {
  return isCorrectiveDistribution(row) && hasDistributionCode(row, ["P", "B"]);
}

/* Why line 1h cannot be figured; undefined when every item it holds has a rule. */
export function line1hGap(inputs: ResolverInputs): string | undefined {
  const corrective = inputs.facts
    .map(parseRetirementDistributionFact)
    .some((fact) => fact !== null && correctiveWithoutRule(fact.distribution));
  if (corrective) {
    return "A corrective distribution with code P (taxable in a prior year) or a designated Roth excess (code B) is not modeled for line 1h.";
  }
  return undefined;
}

export const DEFERRALS_WITH_CORRECTIVE_GAP =
  "W-2 box 12 deferrals are over the 2025 limit and a Form 1099-R with code 8 returns a corrective distribution: it may be the same excess, already on line 1h, and the engine cannot tell.";

/*
 * Line 1h's excess deferrals (excessDeferrals.ts): the amount (undefined when
 * none), whether it waits, the answers it asks, and a gap when a code 8
 * corrective distribution may return the same excess (Pub. 525: "If the
 * distribution was for a 2025 excess deferral, your Form 1099-R should have
 * code 8 ... Add the excess deferral amount to your wages",
 * irs-pub-525-2025::sec::elective-deferrals::b11).
 */
export function line1hDeferrals(inputs: ResolverInputs, correctiveRows: number) {
  const step = excessDeferrals(inputs);
  const wages = step.kind === "amount" && step.amount > 0 ? step.amount : undefined;
  return {
    wages,
    waits: step.kind === "waits",
    gap: wages !== undefined && correctiveRows > 0 ? DEFERRALS_WITH_CORRECTIVE_GAP : undefined,
    questions: Object.fromEntries(
      (step.kind === "waits" ? step.keys : []).map((key) => [key, undefined]),
    ),
  };
}
