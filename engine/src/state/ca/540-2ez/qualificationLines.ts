/*
 * The qualification tests that need the federal lines or the form's own
 * lines 6, 8, 9 and 16 (ca-540-2ez-booklet-2025::sec::check-the-table-below-to-make-sure-you-qualify-to-use-form-540-2ez::b01
 * to b03). Every amount line of the form reads `qualificationGap` first: a
 * return that does not qualify shows the reason on each line, never a wrong
 * amount, and a return whose test still waits leaves the line blank.
 */

import { formatDollars, numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZForm } from "./form540TwoEZBinding.js";
import {
  DEPENDENT_INCOME_FLOOR,
  dependentMinimumWages,
  totalIncomeLimit,
  type TwoEZFilingStatus,
} from "./lines.js";

const read = (form: Form540TwoEZForm, id: string) => numberOrBlank(form[id]) ?? 0;

/* "Dependents | 0 – 3 allowed". */
const MOST_DEPENDENTS = 3;

/* "Types of Income": no other income on Form 1040 and Schedule 1. */
function incomeReasons(form: Form540TwoEZForm, info: Form540TwoEZFilingInfo): string[] {
  const reasons: string[] = [];
  // Lines 1b to 1h: wages, tips and other earned income not on a W-2 box 1.
  if (read(form, "form-1040.line.1z") !== read(form, "form-1040.line.1a")) {
    reasons.push(
      "Form 1040 has earned income beyond W-2 box 1 (lines 1b to 1h), a type of income Form 540 2EZ does not list.",
    );
  }
  // Capital gains other than mutual fund distributions (line-13::b01).
  if (read(form, "form-1040.line.7a") !== sum(info.ca2EZ?.capitalGainDistributions)) {
    reasons.push(
      "The return has capital gains or losses other than 1099-DIV box 2a distributions; Form 540 2EZ reports box 2a only.",
    );
  }
  // Schedule 1 income other than unemployment and a state tax refund, which California does not tax.
  const other = sum(
    read(form, "schedule-1.0.line.10"),
    -read(form, "schedule-1.0.line.1"),
    -read(form, "schedule-1.0.line.7"),
  );
  if (other !== 0) reasons.push("Schedule 1 has income that Form 540 2EZ does not list.");
  // "No adjustments to total income, such as student loan interest deduction, IRA deduction".
  if (read(form, "form-1040.line.10") !== 0) {
    reasons.push("Form 1040 has adjustments to income (line 10); Form 540 2EZ allows none.");
  }
  return reasons;
}

/* "Deduction | Standard deduction only"; "Dependents | 0 – 3 allowed". */
function returnReasons(info: Form540TwoEZFilingInfo): string[] {
  const reasons: string[] = [];
  if (info.mustFile?.["schedule-a"]?.value === true) {
    reasons.push(
      "The return itemizes deductions (Schedule A); Form 540 2EZ takes the standard deduction only.",
    );
  }
  if ((info.dependents?.length ?? 0) > MOST_DEPENDENTS) {
    reasons.push("Form 540 2EZ allows up to three dependents (line-8-dependents::b01).");
  }
  return reasons;
}

/*
 * The Note on dependents of another person (check-the-table...::b03, line-6...::b01).
 *
 * DECISION (2026-11-28, by the author): the wage minimum applies only with
 * line 6 checked. Text A, the line 6 note and FAQ 1: "You cannot use Form 540
 * 2EZ if your total wages are less than the following amounts ... Single:
 * $5,256" and "The amounts above represent the standard deduction minus $450"
 * (line-6-can-you-be-claimed-as-a-dependent::b01, frequently-asked-questions::b01).
 * Text B, the table: "You cannot use Form 540 2EZ if you can be claimed as a
 * dependent and ... You are required to use a modified standard deduction for
 * dependents" (check-the-table...::b03). The engine follows Text B: the amount
 * is the dependent's modified standard deduction test, and the table allows a
 * filer with pension income only. No dollars change: only which form files.
 */
function dependentReasons(
  form: Form540TwoEZForm,
  info: Form540TwoEZFilingInfo,
  status: TwoEZFilingStatus,
): string[] {
  if (form["0.header.claimed_as_dependent"] !== true) return [];
  const reasons: string[] = [];
  if ((info.dependents?.length ?? 0) > 0) {
    reasons.push(
      "A filer whom someone can claim as a dependent and who has a dependent cannot use Form 540 2EZ.",
    );
  }
  if (read(form, "1.line.16_total_income") <= DEPENDENT_INCOME_FLOOR[status]) {
    reasons.push(
      `A dependent of another person with total income of $${formatDollars(DEPENDENT_INCOME_FLOOR[status])} or less cannot use Form 540 2EZ.`,
    );
  }
  if (read(form, "1.line.9_total_wages") < dependentMinimumWages(status)) {
    reasons.push(
      "A dependent of another person with wages under the standard deduction less $450 uses the modified standard deduction, on Form 540.",
    );
  }
  return reasons;
}

/* "Total Income | $100,000 or less (single or head of household) $200,000 or less (...)". */
function incomeLimitReason(form: Form540TwoEZForm, status: TwoEZFilingStatus): string[] {
  const limit = totalIncomeLimit(status);
  return read(form, "1.line.16_total_income") > limit
    ? [
        `Total income is over $${formatDollars(limit)}, the Form 540 2EZ limit for this filing status.`,
      ]
    : [];
}

/*
 * Undefined when the return qualifies, "waiting" while an answer is missing,
 * else the first reason as a gap. Lines 9 to 13 read only the reasons that do
 * not need line 16 (`beforeLine16`), so the form's own lines never wait on
 * each other.
 */
export function qualificationGap(
  form: Form540TwoEZForm,
  info: Form540TwoEZFilingInfo,
  beforeLine16 = false,
): Unsupported | "waiting" | undefined {
  const facts = info.ca2EZ;
  if (facts === undefined || facts.qualificationWaits) return "waiting";
  const status = info.filingStatus;
  // Line 6 is asked (resolveInfo.ts): the dependent tests wait for it.
  if (status === undefined || form["0.header.claimed_as_dependent"] === undefined) return "waiting";
  if (status === "married_filing_separately") {
    return unsupported(
      `Not a Form 540 2EZ return: ${facts.notQualified[0] ?? "married filing separately"}`,
    );
  }
  const reasons = [...facts.notQualified, ...incomeReasons(form, info), ...returnReasons(info)];
  if (!beforeLine16)
    reasons.push(...incomeLimitReason(form, status), ...dependentReasons(form, info, status));
  return reasons.length > 0 ? unsupported(`Not a Form 540 2EZ return: ${reasons[0]}`) : undefined;
}
