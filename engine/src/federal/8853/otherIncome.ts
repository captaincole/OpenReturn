/*
 * The Archer MSA amounts that are "Other income" on Schedule 1 line 8z, not
 * Form 8853 lines: excess employer contributions that W-2 box 1 does not hold,
 * and earnings withdrawn with an excess contribution (Form 1099-SA box 2).
 * Block ids are in irs-8853-inst-2025 unless named.
 */

import { isUnsupported } from "../../lineAmount.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import type { Form8853FilingInfo } from "./filingInfo.js";
import { files8853 } from "./results.js";

/*
 * Excess employer contributions: line 1 over the hidden Part I limit (smaller
 * of line 3 and line 4, floored at 0; ::excess-employer-contributions::b01;
 * decision 8853-1). 0 with no employer contribution; undefined while coverage
 * or compensation waits; the gap of line 1 when Part I has one.
 */
export function excessEmployerOf(info: Form8853FilingInfo): number | Unsupported | undefined {
  if (!files8853(info)) return 0;
  const line1 = info.form8853Lines?.["0.line.1_employer_contributions"];
  if (isUnsupported(line1)) return line1;
  if (typeof line1 !== "number" || line1 <= 0) return 0;
  if (info.form8853EmployerLimit === undefined) return undefined;
  return atLeast(0, line1 - info.form8853EmployerLimit);
}

/*
 * "If the excess wasn't included in income on Form W-2, you must report it as
 * 'Other income' on your tax return" (::excess-employer-contributions::b01):
 * undefined while the box 1 answer, coverage, or compensation waits.
 */
function employerIncomeOf(info: Form8853FilingInfo): number | Unsupported | undefined {
  const excess = excessEmployerOf(info);
  if (excess === undefined || isUnsupported(excess) || excess <= 0) return excess;
  if (info.form8853ExcessEmployerInWages === undefined) return undefined;
  return info.form8853ExcessEmployerInWages ? 0 : excess;
}

/* The two line 8z items for Archer MSAs. */
export interface ArcherMsaOtherIncome {
  employerExcess: number;
  excessEarnings: number;
}

/*
 * The items, undefined while one waits, or the Part I gap. The earnings:
 * "You also withdraw any income earned on the withdrawn contributions and
 * include the earnings in 'Other income' on your tax return for the year you
 * withdraw the contributions and earnings" (::excess-contributions-you-make::b01;
 * usc-26-2025::sec::s220::f-3): Form 1099-SA box 2, cents kept across forms
 * and rounded to whole dollars.
 */
export function archerMsaOtherIncome(
  info: Form8853FilingInfo,
): ArcherMsaOtherIncome | Unsupported | undefined {
  if (!files8853(info)) return { employerExcess: 0, excessEarnings: 0 };
  const employer = employerIncomeOf(info);
  if (employer === undefined || isUnsupported(employer)) return employer;
  return {
    employerExcess: employer,
    excessEarnings: roundDollars(sum(info.form8853ExcessEarnings)),
  };
}

/* Line 8z with the Archer MSA items added; a gap stays, and a wait makes the line wait. */
export function withArcherMsaOtherIncome(
  info: Form8853FilingInfo,
  own: number | Unsupported | undefined,
): number | Unsupported | undefined {
  if (isUnsupported(own)) return own;
  const archer = archerMsaOtherIncome(info);
  if (archer === undefined || isUnsupported(archer)) return archer;
  const amount = archer.employerExcess + archer.excessEarnings;
  return amount > 0 ? sum(own, amount) : own;
}

/* The line 8z type entries of the Archer MSA items, each with its amount. */
export function archerMsaOtherIncomeItems(
  info: Form8853FilingInfo,
): Array<{ description: string; amount: number }> {
  const archer = archerMsaOtherIncome(info);
  if (archer === undefined || isUnsupported(archer)) return [];
  return [
    { description: "Excess employer Archer MSA contributions", amount: archer.employerExcess },
    { description: "Earnings on excess Archer MSA contributions", amount: archer.excessEarnings },
  ].filter((item) => item.amount > 0);
}

/* Whether Form 8853 puts an Archer MSA other-income item on Schedule 1 line 8z, waits for one, or has a gap. */
export function form8853OtherIncomeReaches(info: Form8853FilingInfo): boolean {
  if (!files8853(info)) return false;
  const archer = archerMsaOtherIncome(info);
  if (archer === undefined || isUnsupported(archer)) return true;
  return archer.employerExcess > 0 || archer.excessEarnings > 0;
}
