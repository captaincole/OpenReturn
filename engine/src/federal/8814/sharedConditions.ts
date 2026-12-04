/*
 * The conditions Form 8814 and California's FTB 3803 state in the same words,
 * one rule for both. Each form turns the outcome into its own reason text.
 *
 * - The child's joint return: "The child does not file a joint return for
 *   2025" (irs-8814-inst-2025::sec::general-instructions::b01; 26 U.S.C.
 *   1(g)(2)(C)) and "Does not file a joint return for 2025"
 *   (ca-3803-inst-2025::sec::a-purpose::b01).
 * - The unmarried parents: the custodial parent may elect, and "If you and the
 *   child's other parent were not married but lived together during the year
 *   with the child, you qualify to make the election only if you are the parent
 *   with the higher taxable income" (irs-8814-inst-2025::sec::general-instructions::b03;
 *   ca-3803-inst-2025::sec::b-parents-who-qualify-to-make-the-election::b01, ::b02).
 *   The taxable income is each return's own, so each form passes its answer.
 */

import {
  claimantOf,
  getClaimedDependentFacts,
  livedWithTaxpayerOverHalfYear,
  type ChildInvestmentIncomeFact,
  type DependentFactValue,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";

const TAX_YEAR = 2025;

export type SharedOutcome =
  | { kind: "met" }
  | { kind: "waits"; key: string }
  | { kind: "jointReturn" | "notCustodial" | "lowerIncome" };

const met: SharedOutcome = { kind: "met" };

/*
 * A dependent this return claims has filed no joint return: "An individual
 * shall not be treated as a dependent ... if such individual has made a joint
 * return with the individual's spouse" (26 U.S.C. 152(b)(2)), and the
 * refund-only exception does not reach a child required to file, which the
 * election needs. Any other child answers filesJointReturn. Met while the
 * dependent fact is missing (the age condition waits for it).
 */
export function childJointReturn(
  inputs: ResolverInputs,
  child: ChildInvestmentIncomeFact,
  dependent: DependentFactValue | undefined,
): SharedOutcome {
  if (dependent === undefined) return met;
  const claimed = getClaimedDependentFacts(inputs.facts, TAX_YEAR, claimantOf(inputs)).some(
    (fact) => fact.dependentSlug === child.dependentSlug,
  );
  if (claimed) return met;
  const joint = child.income.filesJointReturn;
  if (joint === undefined) return { kind: "waits", key: child.factKey };
  return joint ? { kind: "jointReturn" } : met;
}

/*
 * An unmarried filer qualifies as the custodial parent (the child lived with
 * the filer more than half the year); one whose child's other parent lived
 * with them during the year qualifies only with the higher taxable income
 * (`higherIncome`, the form's own answer).
 */
export function unmarriedParent(
  child: ChildInvestmentIncomeFact,
  dependentKey: string,
  dependent: DependentFactValue | undefined,
  higherIncome: boolean | undefined,
): SharedOutcome {
  const custodial = dependent && livedWithTaxpayerOverHalfYear(dependent, TAX_YEAR);
  if (custodial === undefined) return { kind: "waits", key: dependentKey };
  if (!custodial) return { kind: "notCustodial" };
  const together = child.income.livedWithOtherParent;
  if (together === undefined) return { kind: "waits", key: child.factKey };
  if (!together) return met;
  if (higherIncome === undefined) return { kind: "waits", key: child.factKey };
  return higherIncome ? met : { kind: "lowerIncome" };
}
