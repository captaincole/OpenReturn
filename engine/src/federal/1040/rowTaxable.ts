import {
  hasDistributionCode,
  readPlanRollover,
  type RetirementDistributionFact,
  type RetirementDistributionFactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";

/*
 * Code Q is not taxable. Codes J and T take the taxable part from Form 8606
 * Part III (rothTaxable in resolveInfo.ts), so box 2a is not used here.
 *
 * Code Y: "New code Y for box 7. We added a new code "Y" to the list of codes
 * for box 7 to identify a qualified charitable distribution (QCD)"
 * (irs-1099r-inst-2025::sec::what-s-new::b01), "use code Y with: Code 7 ...,
 * Code 4 ..." (::box-7-distribution-code-s::b05, ::b06). The row keeps the
 * taxable amount of its other code; Form 1040 takes the stated QCD off line 4b
 * (Exception 3, federal/1040/incomeAnswers.ts) and asks for it when a row
 * shows code Y (answers.ts).
 */
export function rowTaxable(distribution: RetirementDistributionFactValue): number | undefined {
  if (distribution.box7.includes("Q")) return 0;
  if (hasDistributionCode(distribution, ["J", "T"])) return undefined;
  if (distribution.box2a === undefined && distribution.box2b?.taxableAmountNotDetermined === true)
    return undefined;
  return distribution.box2a ?? distribution.box1;
}

/*
 * An employer-plan row's amount in income after the person's own 60-day
 * rollover (`retirement.plan_rollover`), as Form 1040 line 5b figures it:
 * "From this amount [box 1], subtract any contributions (usually shown in
 * box 5) that were taxable to you when made. From that result, subtract the
 * amount of the rollover" (irs-1040-inst-2025::sec::age-or-combined-ages-at::b02).
 * A form that taxes what is "includible in income" (Form 5329 line 1,
 * irs-5329-inst-2025::sec::line-1::b01) reads it here, so it and line 5b take
 * the same rollover off. With no rollover stated, the row's own taxable amount.
 */
export function planRowTaxableAfterRollover(
  factByKey: ReadonlyMap<string, unknown>,
  fact: RetirementDistributionFact,
): number | undefined {
  const taxable = rowTaxable(fact.distribution);
  const rolledOver = readPlanRollover(factByKey, fact.payerSlug, fact.distributionId) ?? 0;
  if (taxable === undefined || rolledOver <= 0 || fact.distribution.box7IraSepSimple)
    return taxable;
  const { box1, box5 } = fact.distribution;
  return Math.min(taxable, atLeast(0, box1 - sum(box5) - rolledOver));
}
