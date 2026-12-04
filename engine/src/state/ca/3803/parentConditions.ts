/*
 * The election's conditions that name the parent and the child's own return:
 * which parent may elect (ca-3803-inst-2025::sec::b-parents-who-qualify-to-make-the-election::b01,
 * ::b02; section 1(g)(5)), and "Does not file a joint return for 2025"
 * (::a-purpose::b01; section 1(g)(2)(C)).
 */

import type { ChildInvestmentIncomeFact, DependentFactValue } from "../../../facts/index.js";
import {
  childJointReturn,
  unmarriedParent,
  type SharedOutcome,
} from "../../../federal/8814/sharedConditions.js";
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
  return fromShared(
    unmarriedParent(child, dependentKey, dependent, income.higherCaliforniaTaxableIncome),
  );
}

/* A shared outcome (federal/8814/sharedConditions.ts) as this form's condition, with FTB 3803's reasons. */
function fromShared(outcome: SharedOutcome): Condition {
  if (outcome.kind === "met") return met;
  if (outcome.kind === "waits") return waitsFor(outcome.key);
  if (outcome.kind === "jointReturn") return fails(PARENT_GAPS.jointReturn);
  if (outcome.kind === "notCustodial") return fails(PARENT_GAPS.notCustodial);
  return fails(PARENT_GAPS.lowerIncomeTogether);
}

/* "Does not file a joint return for 2025": the rule Form 8814 shares (childJointReturn). */
export function jointReturnCondition(
  inputs: ResolverInputs,
  child: ChildInvestmentIncomeFact,
  dependent: DependentFactValue | undefined,
): Condition {
  return fromShared(childJointReturn(inputs, child, dependent));
}
