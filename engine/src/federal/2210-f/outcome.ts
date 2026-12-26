/*
 * Form 2210-F for one return: the answers (filing info) and the return's
 * amounts go into the pure form (lines.ts). The bindings and Form 1040 line 38
 * (2210/receivers.ts) read the outcome.
 */

import {
  partIGap,
  partIReturnAmounts,
  type PartIReturnAmounts,
  type ReturnAccessor,
} from "../2210/returnAmounts.js";
import type { Form2210FAnswers, Form2210FFilingInfo } from "./filingInfo.js";
import { form2210FLines, neverFiles, type Form2210FInputs, type Form2210FLines } from "./lines.js";

export type Form2210FOutcome =
  | { kind: "not_filed" }
  /* lines: Part II to line 9, once the return's amounts are known and an answer waits. */
  | { kind: "waiting"; lines?: Partial<Form2210FLines> }
  | { kind: "gap"; reason: string }
  | { kind: "figured"; lines: Form2210FLines };

/* True while an answer the form needs is missing. */
function waits(answers: Form2210FAnswers): boolean {
  return (
    answers.jointReturn2024 === undefined ||
    answers.filedAndPaidByMarch2 === undefined ||
    (answers.noTwelveMonthReturn
      ? answers.noLiabilityFullYearResident === undefined
      : answers.priorYearTax === undefined) ||
    (answers.waiver?.request === "part" && answers.waiver.amount === undefined)
  );
}

function formInputs(
  amounts: PartIReturnAmounts,
  info: Form2210FFilingInfo,
  answers: Form2210FAnswers,
): Form2210FInputs {
  return {
    taxAfterCredits: amounts.taxAfterCredits,
    otherTaxes: amounts.otherTaxesWithoutHousehold,
    householdEmploymentTaxes: amounts.householdEmploymentTaxes,
    incomeTaxWithheld: amounts.incomeTaxWithheld,
    refundableCredits: amounts.refundableCredits,
    section1062NetTaxLiability: answers.section1062NetTaxLiability,
    withholding: amounts.withholding,
    priorYearTax: answers.priorYearTax,
    paymentsByDueDate: answers.paymentsByDueDate,
    latePayments: answers.latePayments,
    underpaymentPaidOn: answers.underpaymentPaidOn,
    filedAndPaidByMarch2: answers.filedAndPaidByMarch2 === true,
    jointReturn2024: answers.jointReturn2024 === true,
    jointReturn2025: info.filingStatus === "married_filing_jointly",
    waiver: answers.waiver && {
      request: answers.waiver.request,
      amount: answers.waiver.amount ?? 0,
    },
  };
}

export function form2210FOutcome(
  form: ReturnAccessor,
  info: Form2210FFilingInfo,
): Form2210FOutcome {
  if (info.mustFile?.["form-2210-f"]?.value !== true) return { kind: "not_filed" };
  if (info.form2210FGap) return { kind: "gap", reason: info.form2210FGap };
  const gap = partIGap(form, info);
  if (gap) return { kind: "gap", reason: gap };
  const answers = info.form2210F;
  const amounts = partIReturnAmounts(form, info);
  if (!answers || !amounts || !info.filingStatus) return { kind: "waiting" };
  if (!waits(answers)) {
    return { kind: "figured", lines: form2210FLines(formInputs(amounts, info, answers)) };
  }
  /*
   * Lines 3, 6 and 9 under $1,000, or a return filed and paid by March 2: no Form
   * 2210-F with any 2024 tax, so no answer waits, as in Form 2210
   * (2210/outcome.ts, linesBefore2024).
   */
  const before2024 = form2210FLines(
    formInputs(amounts, info, { ...answers, priorYearTax: undefined }),
  );
  if (neverFiles(before2024)) return { kind: "figured", lines: before2024 };
  const { line1, line2, line3, line4, line6, line7, line8, line9 } = before2024;
  const upToLine9 = { line1, line2, line3, line4, line6, line7, line8, line9 };
  /*
   * As on Form 2210 (2210/outcome.ts): with no box, "leave the penalty line on your return
   * blank, and don't attach Form 2210-F. If you owe the penalty, the IRS will send you a bill"
   * (irs-2210f-inst-2025::sec::the-irs-will-figure-the-penalty-for::b01).
   */
  return answers.priorYearLeftToCpa
    ? { kind: "figured", lines: { ...upToLine9, boxA: false, boxB: false } }
    : { kind: "waiting", lines: upToLine9 };
}
