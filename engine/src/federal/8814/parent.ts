/*
 * The conditions on the parent and on the child's own return
 * (irs-8814-inst-2025::sec::general-instructions::b01, ::b03;
 * ::parents-who-don-t-file-a-joint-return::b01–b03; 26 U.S.C. 1(g)(2)(C),
 * 1(g)(5), 1(g)(7)(A)(iv)). "Only the parent whose tax return is used can make
 * the election" (::parents-who-don-t-file-a-joint-return::b01).
 */

import {
  isClaimedDependent,
  livedWithTaxpayerOverHalfYear,
  normalizeRelationship,
  QUALIFYING_CHILD_RELATIONSHIPS,
  type ChildInvestmentIncomeFactValue,
  type DependentFactValue,
} from "../../facts/index.js";
import type { FilingStatus } from "../../values.js";
import { answerCondition, fails, met, waitsFor, type Condition } from "./condition.js";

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

/* An unmarried custodial parent qualifies, unless the other parent lived there during the year and earned more (general-instructions::b03). */
function unmarriedCondition(
  factKey: string,
  income: ChildInvestmentIncomeFactValue,
  custodial: boolean,
): Condition {
  if (!custodial) return fails(PARENT_GAPS.notCustodialParent);
  const together = income.livedWithOtherParent;
  if (together === undefined) return waitsFor(factKey);
  if (!together) return met;
  return answerCondition(
    income.higherTaxableIncome,
    factKey,
    false,
    PARENT_GAPS.lowerTaxableIncome,
  );
}

/* Which parent's return may elect, by filing status and custody. */
function parentCondition(
  status: FilingStatus | undefined,
  factKey: string,
  dependentKey: string,
  dependent: DependentFactValue,
  income: ChildInvestmentIncomeFactValue,
): Condition {
  if (status === undefined) return waitsFor(FILING_STATUS_KEY);
  if (status === "married_filing_separately") {
    return answerCondition(
      income.higherTaxableIncome,
      factKey,
      false,
      PARENT_GAPS.lowerTaxableIncome,
    );
  }
  const custodial = livedWithTaxpayerOverHalfYear(dependent, TAX_YEAR);
  if (custodial === undefined) return waitsFor(dependentKey);
  if (status !== "married_filing_jointly") return unmarriedCondition(factKey, income, custodial);
  if (custodial) return met;
  return answerCondition(
    income.spouseIsOtherParent,
    factKey,
    false,
    PARENT_GAPS.notCustodialParent,
  );
}

/* A child on this return's Dependents table has filed no joint return (152(b)(2)); another child answers. */
function jointReturnCondition(
  factKey: string,
  dependent: DependentFactValue,
  income: ChildInvestmentIncomeFactValue,
): Condition {
  if (isClaimedDependent(dependent)) return met;
  return answerCondition(income.filesJointReturn, factKey, true, PARENT_GAPS.childJointReturn);
}

/* The parent's conditions and the child's joint return; none while the dependent fact is missing. */
export function parentConditions(
  status: FilingStatus | undefined,
  factKey: string,
  dependentKey: string,
  dependent: DependentFactValue | undefined,
  income: ChildInvestmentIncomeFactValue,
): Condition[] {
  if (dependent === undefined) return [];
  return [
    relationshipCondition(dependent),
    parentCondition(status, factKey, dependentKey, dependent, income),
    jointReturnCondition(factKey, dependent, income),
  ];
}
