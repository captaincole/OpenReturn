/*
 * The conditions on the parent and on the child's own return
 * (irs-8814-inst-2025::sec::general-instructions::b01, ::b03;
 * ::parents-who-don-t-file-a-joint-return::b01–b03; 26 U.S.C. 1(g)(2)(C),
 * 1(g)(5), 1(g)(7)(A)(iv)). "Only the parent whose tax return is used can make
 * the election" (::parents-who-don-t-file-a-joint-return::b01).
 */

import {
  livedWithTaxpayerOverHalfYear,
  normalizeRelationship,
  QUALIFYING_CHILD_RELATIONSHIPS,
  type ChildInvestmentIncomeFact,
  type DependentFactValue,
} from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import type { FilingStatus } from "../../values.js";
import { answerCondition, fails, met, waitsFor, type Condition } from "./condition.js";
import { childJointReturn, unmarriedParent, type SharedOutcome } from "./sharedConditions.js";

const TAX_YEAR = 2025;
const FILING_STATUS_KEY = "decisions.scope.filing_status";

export const PARENT_GAPS = {
  notParent:
    "The child is not the filer's child or stepchild; only a parent can make the Form 8814 election (irs-8814-inst-2025::sec::general-instructions::b03).",
  notCustodialParent:
    "The child lived with the filer half the year or less: the custodial parent's return makes the Form 8814 election (irs-8814-inst-2025::sec::general-instructions::b03).",
  lowerTaxableIncome:
    "The other parent had the higher taxable income: only that parent's return can make the Form 8814 election (irs-8814-inst-2025::sec::parents-who-don-t-file-a-joint-return::b01).",
  childJointReturn:
    "The child files a joint return for 2025, so the parents cannot report the child's income on Form 8814.",
} as const;

/* A child or stepchild by relationship; any other qualifying-child relationship is not the filer's child. */
const CHILD_RELATIONSHIPS: ReadonlySet<string> = new Set([
  "son",
  "daughter",
  "child",
  "adopted son",
  "adopted daughter",
  "adopted child",
  "stepson",
  "stepdaughter",
  "stepchild",
  "foster child",
]);

/*
 * A sibling, grandchild, niece or nephew is not the filer's child. Own
 * reading: a foster child is left to the decision, as is a relationship the
 * lists do not name.
 */
function relationshipCondition(dependent: DependentFactValue): Condition {
  const relationship = normalizeRelationship(dependent.relationship ?? "");
  const notChild =
    QUALIFYING_CHILD_RELATIONSHIPS.has(relationship) && !CHILD_RELATIONSHIPS.has(relationship);
  return notChild ? fails(PARENT_GAPS.notParent) : met;
}

/* A shared outcome (sharedConditions.ts) as this form's condition, with Form 8814's reasons. */
function fromShared(outcome: SharedOutcome): Condition {
  if (outcome.kind === "met") return met;
  if (outcome.kind === "waits") return waitsFor(outcome.key);
  if (outcome.kind === "jointReturn") return fails(PARENT_GAPS.childJointReturn);
  if (outcome.kind === "notCustodial") return fails(PARENT_GAPS.notCustodialParent);
  return fails(PARENT_GAPS.lowerTaxableIncome);
}

/* Which parent's return may elect, by filing status and custody. */
function parentCondition(
  status: FilingStatus | undefined,
  child: ChildInvestmentIncomeFact,
  dependentKey: string,
  dependent: DependentFactValue,
): Condition {
  const { factKey, income } = child;
  if (status === undefined) return waitsFor(FILING_STATUS_KEY);
  if (status === "married_filing_separately") {
    return answerCondition(
      income.higherTaxableIncome,
      factKey,
      false,
      PARENT_GAPS.lowerTaxableIncome,
    );
  }
  if (status !== "married_filing_jointly") {
    return fromShared(unmarriedParent(child, dependentKey, dependent, income.higherTaxableIncome));
  }
  const custodial = livedWithTaxpayerOverHalfYear(dependent, TAX_YEAR);
  if (custodial === undefined) return waitsFor(dependentKey);
  if (custodial) return met;
  return answerCondition(
    income.spouseIsOtherParent,
    factKey,
    false,
    PARENT_GAPS.notCustodialParent,
  );
}

/* The parent's conditions and the child's joint return; none while the dependent fact is missing. */
export function parentConditions(
  inputs: ResolverInputs,
  child: ChildInvestmentIncomeFact,
  dependentKey: string,
  dependent: DependentFactValue | undefined,
): Condition[] {
  if (dependent === undefined) return [];
  return [
    relationshipCondition(dependent),
    parentCondition(filingStatusOf(inputs), child, dependentKey, dependent),
    fromShared(childJointReturn(inputs, child, dependent)),
  ];
}
