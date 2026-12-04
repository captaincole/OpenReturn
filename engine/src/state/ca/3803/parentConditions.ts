/*
 * The election's conditions that name the parent and the child's own return:
 * which parent may elect (ca-3803-inst-2025::sec::b-parents-who-qualify-to-make-the-election::b01,
 * ::b02; section 1(g)(5)), and "Does not file a joint return for 2025"
 * (::a-purpose::b01; section 1(g)(2)(C)).
 */

import {
  claimantOf,
  getClaimedDependentFacts,
  livedWithTaxpayerOverHalfYear,
  type ChildInvestmentIncomeFact,
  type DependentFactValue,
} from "../../../facts/index.js";
import { californiaFilingStatusOf, type ResolverInputs } from "../../../resolverInputs.js";
import type { FilingStatus } from "../../../values.js";

const TAX_YEAR = 2025;
const FILING_STATUS_KEY = "decisions.scope.filing_status";
const NOT_ELECTED = "so the parents cannot report it on FTB 3803";

export const PARENT_GAPS = {
  jointReturn: `The child files a joint return for 2025, ${NOT_ELECTED}.`,
  lowerIncomeSeparate: `On a separate return only the spouse or RDP with the higher taxable income may elect, ${NOT_ELECTED} on this return.`,
  notCustodial: `An unmarried parent may elect only as the custodial parent (the child lived with the filer more than half the year), ${NOT_ELECTED} on this return.`,
  lowerIncomeTogether: `Unmarried parents who lived together with the child: only the parent with the higher taxable income may elect, ${NOT_ELECTED} on this return.`,
} as const;

/* A condition's outcome: a reason the child is not elected, the answers it waits for, or neither. */
export interface Condition {
  gap?: string;
  missing: string[];
}

export const met: Condition = { missing: [] };
export const fails = (gap: string): Condition => ({ gap, missing: [] });
export const waitsFor = (key: string): Condition => ({ missing: [key] });

const answer = (value: boolean | undefined, key: string, whenFalse: Condition): Condition =>
  value === undefined ? waitsFor(key) : value ? met : whenFalse;

const UNMARRIED: ReadonlySet<FilingStatus> = new Set<FilingStatus>([
  "single",
  "head_of_household",
  "qualifying_surviving_spouse",
]);

/*
 * The parent's condition by the California filing status. A joint return
 * qualifies. A separate return qualifies with the higher taxable income. An
 * unmarried filer qualifies as the custodial parent; one who lived with the
 * child's other parent qualifies only with the higher taxable income.
 */
export function parentCondition(
  inputs: ResolverInputs,
  child: ChildInvestmentIncomeFact,
  dependentKey: string,
  dependent: DependentFactValue | undefined,
): Condition {
  const status = californiaFilingStatusOf(inputs);
  const { income, factKey } = child;
  if (status === undefined) return waitsFor(FILING_STATUS_KEY);
  if (status === "married_filing_jointly") return met;
  if (!UNMARRIED.has(status)) {
    return answer(
      income.higherCaliforniaTaxableIncome,
      factKey,
      fails(PARENT_GAPS.lowerIncomeSeparate),
    );
  }
  const custodial = dependent && livedWithTaxpayerOverHalfYear(dependent, TAX_YEAR);
  if (custodial === undefined) return waitsFor(dependentKey);
  if (!custodial) return fails(PARENT_GAPS.notCustodial);
  if (income.livedWithOtherParent === undefined) return waitsFor(factKey);
  if (!income.livedWithOtherParent) return met;
  return answer(
    income.higherCaliforniaTaxableIncome,
    factKey,
    fails(PARENT_GAPS.lowerIncomeTogether),
  );
}

/*
 * "Does not file a joint return for 2025." A dependent the return claims
 * cannot have filed one: "An individual shall not be treated as a dependent ...
 * if such individual has made a joint return with the individual's spouse"
 * (section 152(b)(2)), and the refund-only exception does not reach a child
 * required to file, which the election needs. Any other child is asked, once
 * the dependent fact is in (the age condition waits for it).
 */
export function jointReturnCondition(
  inputs: ResolverInputs,
  child: ChildInvestmentIncomeFact,
  dependent: DependentFactValue | undefined,
): Condition {
  if (dependent === undefined) return met;
  const claimed = getClaimedDependentFacts(inputs.facts, TAX_YEAR, claimantOf(inputs)).some(
    (fact) => fact.dependentSlug === child.dependentSlug,
  );
  if (claimed) return met;
  const joint = child.income.filesJointReturn;
  if (joint === undefined) return waitsFor(child.factKey);
  return joint ? fails(PARENT_GAPS.jointReturn) : met;
}
