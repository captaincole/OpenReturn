/*
 * Which of last year's joint amounts this return uses. A filer is asked for a share
 * only when a form of this return reads it (DECISION priorYear-1).
 */

import type { DeductionsSummary } from "../../deductions/evaluate.js";
import type { FormsPass } from "../../evaluateForms.js";
import {
  CA_CAPITAL_LOSS_CARRYOVER_KEY,
  CA_NOL_KEYS,
  CA_PAYMENT_KEYS,
  CA_PRIOR_YEAR_AMT_KEYS,
  ESTIMATED_TAX_KEYS,
  INVESTMENT_INTEREST_KEYS,
  PRIOR_YEAR_KEYS,
  QBI_LOSS_CARRYFORWARD_KEY,
  QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
} from "../../facts/index.js";
import { asksNothingYet } from "../../pendingInputs.js";
import type { AnyFormField, EvaluatedForm } from "../../types.js";
import { amountOf } from "./carriedAmounts.js";
import type { DerivedPriorYearFact } from "./emitContext.js";

/* This return, evaluated with none of the amounts that wait for a share. */
interface ReturnWithoutThem extends Pick<FormsPass, "forms" | "filingInfo"> {
  deductions: DeductionsSummary;
  /* The facts that the forms wait for. */
  asked: readonly string[];
}

const GIFTS = "charitable.carryover";

const CALIFORNIA = ["form-540", "form-540nr"];
const FOREIGN_TAX_CREDIT = ["form-1116"];
const QBI = ["form-8995", "form-8995-a"];

/*
 * The forms that read an amount. An amount with no row is always read: it files its own
 * form (a capital loss, a net operating loss, investment interest, the minimum tax).
 */
const READERS: Readonly<Record<string, readonly string[]>> = {
  [ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied]: ["form-1040"],
  [PRIOR_YEAR_KEYS.federalTax]: ["form-2210", "form-2210-f"],
  [GIFTS]: ["schedule-a"],
  [PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive]: FOREIGN_TAX_CREDIT,
  [PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral]: FOREIGN_TAX_CREDIT,
  [QBI_LOSS_CARRYFORWARD_KEY]: QBI,
  [QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY]: QBI,
  /* Form 540 2EZ has no line for it, so it rules that form out. Schedule A line 5a deducts it. */
  [CA_PAYMENT_KEYS.priorYearOverpaymentApplied]: [...CALIFORNIA, "form-540-2ez", "schedule-a"],
  [CA_CAPITAL_LOSS_CARRYOVER_KEY]: CALIFORNIA,
  [INVESTMENT_INTEREST_KEYS.caDisallowedCarryover]: CALIFORNIA,
  [CA_NOL_KEYS.priorYearCarryovers]: CALIFORNIA,
  [CA_PRIOR_YEAR_AMT_KEYS.amt]: CALIFORNIA,
  [CA_PRIOR_YEAR_AMT_KEYS.creditCarryover]: CALIFORNIA,
};

/* On the settled return, or not decided yet. */
function mayFile(form: EvaluatedForm<AnyFormField> | undefined): boolean {
  return form !== undefined && (!form.mustFile.ok || form.mustFile.value);
}

/*
 * An amount can decide which form files, and then no form reads it before its share is
 * stated. Unused foreign tax ends the election that takes the credit with no Form 1116
 * (federal/1116/resolveInfo.ts), and unused gifts can make itemizing beat the standard
 * deduction. The whole joint amount is the most that a share can be.
 */
function decidesTheForm({ key, value }: DerivedPriorYearFact, now: ReturnWithoutThem): boolean {
  if (key === PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive) {
    return now.filingInfo.foreignTax?.election === true;
  }
  if (key !== GIFTS) return false;
  const { federal, ca } = now.deductions.comparison ?? {};
  return [federal, ca].some((each) => each && each.margin + (amountOf(value) ?? 0) > 0);
}

export function isAmountRead(amount: DerivedPriorYearFact, now: ReturnWithoutThem): boolean {
  const readers = READERS[amount.key];
  if (!readers || now.asked.includes(amount.key) || decidesTheForm(amount, now)) return true;
  return readers.some((formId) => {
    const form = now.forms.get(formId);
    return form !== undefined && mayFile(form) && !asksNothingYet(form);
  });
}
