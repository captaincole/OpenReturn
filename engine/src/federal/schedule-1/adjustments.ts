/* Schedule 1 Part II adjustments the resolver reads from facts. */

import { EDUCATOR_EXPENSE_KEYS, isInterestFactKey } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { factsInCategory, num, type ResolverInputs } from "../../resolverInputs.js";

/* irs-1040-inst-2025::sec::adjustments-to::b01: "up to $300 of qualified expenses you paid in 2025". */
const EDUCATOR_EXPENSE_LIMIT_2025 = 300;

/*
 * Line 11: each eligible educator's qualified expenses, at most $300 each. Only a
 * joint return adds the spouse's ("If you and your spouse are filing jointly and
 * both of you were eligible educators, the maximum deduction is $600. However,
 * neither spouse can deduct more than $300"). Undefined when no educator expense
 * is recorded, so the line stays blank.
 */
export function educatorExpenseDeduction(
  inputs: ResolverInputs,
  jointReturn: boolean,
): number | undefined {
  const taxpayer = num(inputs, EDUCATOR_EXPENSE_KEYS.taxpayer);
  const spouse = jointReturn ? num(inputs, EDUCATOR_EXPENSE_KEYS.spouse) : undefined;
  if (taxpayer === undefined && spouse === undefined) return undefined;
  const allowed = (paid: number | undefined) =>
    paid === undefined ? 0 : Math.min(atLeast(0, paid), EDUCATOR_EXPENSE_LIMIT_2025);
  return sum(allowed(taxpayer), allowed(spouse));
}

/*
 * Line 11 before Form 8815's exclusion, whole dollars: what a modified AGI
 * "determined without regard to" section 135 takes (usc-26-2025::sec::s86::b,
 * ::s469::i-3-E), as section 62(d)(2) reduces the expenses only by the amount
 * excludable under section 135. Without Form 8815 it is line 11 itself.
 */
export const educatorExpensesBeforeExclusion = (info: {
  educatorExpenses?: number;
}): number | undefined => roundDollars(info.educatorExpenses);

/* Each educator's stated expenses, the spouse's only on a joint return. */
export interface EducatorExpensesPaid {
  taxpayer?: number;
  spouse?: number;
}

export function educatorExpensesPaid(
  inputs: ResolverInputs,
  jointReturn: boolean,
): EducatorExpensesPaid | undefined {
  const taxpayer = num(inputs, EDUCATOR_EXPENSE_KEYS.taxpayer);
  const spouse = jointReturn ? num(inputs, EDUCATOR_EXPENSE_KEYS.spouse) : undefined;
  if (taxpayer === undefined && spouse === undefined) return undefined;
  return { taxpayer, spouse };
}

/*
 * Line 11 with Form 8815: "You must reduce your qualified expenses by ...
 * Excludable U.S. series EE and I savings bond interest from Form 8815"
 * (irs-1040-inst-2025::sec::adjustments-to::b02), as "A deduction shall be
 * allowed under subsection (a)(2)(D) for expenses only to the extent the amount
 * of such expenses exceeds the amount excludable under section 135"
 * (usc-26-2025::sec::s62::d-2). So the deduction is at most the expenses less
 * the excluded interest, and at most $300 for each educator. On a joint return
 * the reduction comes off the couple's expenses together (QUESTIONS.md).
 */
export function educatorExpensesAfterExclusion(
  paid: EducatorExpensesPaid,
  excluded: number,
): number {
  const allowed = (amount: number | undefined) =>
    amount === undefined ? 0 : Math.min(atLeast(0, amount), EDUCATOR_EXPENSE_LIMIT_2025);
  const capped = sum(allowed(paid.taxpayer), allowed(paid.spouse));
  const total = sum(atLeast(0, paid.taxpayer ?? 0), atLeast(0, paid.spouse ?? 0));
  return Math.min(capped, atLeast(0, total - excluded));
}

/*
 * Line 18: the penalty on early withdrawal of savings, 1099-INT box 2 summed over
 * every account, cents kept (irs-1040-inst-2025::sec::line-18::b01: "The Form
 * 1099-INT or Form 1099-OID you received will show the amount of any penalty you
 * were charged"). Form 1099-OID has no fact kind yet. Undefined when no 1099-INT
 * prints box 2.
 */
export function earlyWithdrawalPenalty(inputs: ResolverInputs): number | undefined {
  const penalties = factsInCategory(inputs, "investment_income")
    .filter((row) => isInterestFactKey(row.key))
    .map((row) => (row.value as Record<string, unknown>)?.box2)
    .filter((box2): box2 is number => typeof box2 === "number" && Number.isFinite(box2));
  return penalties.length > 0 ? sum(...penalties) : undefined;
}
