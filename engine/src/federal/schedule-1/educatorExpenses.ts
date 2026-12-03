/*
 * Schedule 1 line 11, educator expenses: at most $300 per eligible educator
 * (adjustments.ts), less the savings bond interest Form 8815 excludes. "You must
 * reduce your qualified expenses by ... Excludable U.S. series EE and I savings
 * bond interest from Form 8815" (irs-1040-inst-2025::sec::adjustments-to::b02;
 * usc-26-2025::sec::s62::d-2). The stated expenses are before that reduction
 * (facts/kinds/educatorExpenses.ts), and Form 8815 line 9 takes them so
 * ("do not reduce your educator expenses, if any, by the amount on Form 8815,
 * line 14", irs-8815-form-2025::sec::step-action::b02), so the two forms do not
 * read each other.
 */

import type { FormAccessor } from "../../defineForm.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import {
  savingsBondExclusionWaits,
  type TaxableInterestInfo,
} from "../schedule-b/interestLines.js";
import { educatorExpensesAfterExclusion } from "./adjustments.js";
import type { Schedule1FilingInfo } from "./filingInfo.js";
import type { Schedule1 } from "./types.js";

const FORM_8815_LINE_14 = "form-8815.0.line.14_excludable_bond_interest";

/*
 * Forms that read line 11 and that Form 8815 line 9 reads: Form 1040 line 6b
 * (the Social Security Benefits Worksheet), and Forms 8582 and 8990 through
 * Schedules C and E. Each figures its income before this exclusion, but reads
 * the line itself, so line 11 cannot wait for line 14 there.
 */
const FORMS_READ_BY_FORM_8815 = ["form-8582", "form-8990"] as const;

export const EDUCATOR_EXPENSES_LOOP =
  "Educator expenses with Form 8815 and Social Security benefits, Form 8582 or Form 8990: line 11 subtracts Form 8815 line 14 (irs-1040-inst-2025::sec::adjustments-to::b02), and that form reads line 11 before the exclusion, while Form 8815 line 9 reads it; the engine does not give that form the expenses before the exclusion yet.";

function line11ReadBeforeExclusion(info: Schedule1FilingInfo): boolean {
  return (
    info.socialSecurityOnReturn === true ||
    FORMS_READ_BY_FORM_8815.some((formId) => info.mustFile?.[formId]?.value === true)
  );
}

/* Line 11 waits for Form 8815 line 14 (line 26 waits with it). */
export function line11Waits(form: FormAccessor<Schedule1>, info: Schedule1FilingInfo): boolean {
  if (info.educatorExpenses === undefined || info.mustFile?.["form-8815"]?.value !== true) {
    return false;
  }
  if (line11ReadBeforeExclusion(info)) return false;
  return savingsBondExclusionWaits(form, info as TaxableInterestInfo);
}

/*
 * Line 11. Without Form 8815 it is the stated expenses, at most $300 each.
 * With it, the expenses less line 14; blank while line 14 waits, and the
 * deduction as stated when the form stops before line 14 (nothing excluded).
 */
export function line11(
  form: FormAccessor<Schedule1>,
  info: Schedule1FilingInfo,
): number | Unsupported | undefined {
  const beforeExclusion = roundDollars(info.educatorExpenses);
  if (beforeExclusion === undefined) return undefined;
  if (info.mustFile?.["form-8815"]?.value !== true) return beforeExclusion;
  if (line11ReadBeforeExclusion(info)) return unsupported(EDUCATOR_EXPENSES_LOOP);
  const excluded = form[FORM_8815_LINE_14];
  if (typeof excluded !== "number") {
    const waits = savingsBondExclusionWaits(form, info as TaxableInterestInfo);
    return waits ? undefined : beforeExclusion;
  }
  return roundDollars(educatorExpensesAfterExclusion(info.educatorExpensesPaid ?? {}, excluded));
}
