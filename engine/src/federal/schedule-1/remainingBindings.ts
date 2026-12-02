/*
 * Schedule 1 lines 1, 7's repayment, 8j to 8v, 24b, 24c, 24g, 24k, 24z and the
 * header, spread into bindings.ts. Each rule names its block of
 * irs-1040-inst-2025; the arithmetic is in otherLines.ts and stateRefund.ts.
 */

import type { BindingFn, FormAccessor } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import type { Schedule1FilingInfo } from "./filingInfo.js";
import {
  olympicAgiLimit,
  olympicExclusion,
  rentalExpenseDeduction,
  unemploymentAfterRepayment,
} from "./otherLines.js";
import type { Schedule1 } from "./types.js";

type Bindings = Partial<{ [K in keyof Schedule1]: BindingFn<Schedule1, Schedule1FilingInfo, K> }>;

export const HEADER_NAME_HELD =
  "The names print on every Schedule 1, so binding them changes the locked golden PDF of each of the 198 scenarios that file it, answer-key scenarios among them; a person decides when to regenerate them (QUESTIONS.md, proposal 1).";
const REPAYMENT_WITHOUT_1099G =
  "A repayment of unemployment compensation larger than the 2025 Form 1099-G box 1 amounts repays an earlier year's compensation: Pub. 525, Repayments, decides how it is reported, and the engine does not model it.";
const RENTAL_LOSS =
  "Line 24b: the personal property rental's expenses are more than its income on line 8l. The net loss is a passive activity loss (Form 8582), and the engine does not route it.";
const OLYMPIC_CIRCULAR =
  "Line 24c with Social Security benefits, Form 8815, Form 8582 or Form 8990: each reads Schedule 1 line 25 to figure an amount in total income, and the adjusted gross income test for the medals reads total income, so the two figures depend on each other; the engine does not solve them.";
const OLYMPIC_WITH_WORKSHEETS =
  "Line 24c above $1,000,000 of total income with an IRA deduction or student loan interest: their worksheets read line 25, and the adjusted gross income test reads their lines; the engine does not solve them together.";

/* The forms that read Schedule 1 line 25 or 26 for an amount in Form 1040 line 9. */
const FORMS_READING_LINE_25 = ["form-8815", "form-8582", "form-8990"] as const;

/* Line 1: the worksheet's line 9, blank when none of the refund is taxable. */
function line1(_: unknown, info: Schedule1FilingInfo) {
  if (info.stateRefundGap) return unsupported(info.stateRefundGap);
  const taxable = roundDollars(info.stateRefundTaxable);
  return taxable !== undefined && taxable > 0 ? taxable : undefined;
}

/*
 * Line 7: Form 1099-G box 1 less a 2025 repayment, "Enter the result on line 7.
 * Also, check the box on line 7 and enter the amount you repaid in the entry
 * space" (irs-1040-inst-2025::sec::line-7::b01).
 */
export function line7(_: unknown, info: Schedule1FilingInfo) {
  const repaid = info.unemploymentRepaid ?? 0;
  if (repaid <= 0) return roundDollars(info.unemploymentCompensation);
  const net = unemploymentAfterRepayment(info.unemploymentCompensation ?? 0, repaid);
  return net === undefined ? unsupported(REPAYMENT_WITHOUT_1099G) : roundDollars(net);
}

const repaidOnLine7 = (form: FormAccessor<Schedule1>, info: Schedule1FilingInfo) =>
  (info.unemploymentRepaid ?? 0) > 0 && typeof form["0.line.7"] === "number";

/* Line 24b: the stated expenses, at most line 8l's income (otherLines.ts). */
function line24b(_: unknown, info: Schedule1FilingInfo) {
  const expenses = info.personalPropertyRentalExpenses;
  if (expenses === undefined) return undefined;
  const allowed = rentalExpenseDeduction(info.personalPropertyRental ?? 0, expenses);
  return allowed === undefined ? unsupported(RENTAL_LOSS) : roundDollars(allowed);
}

/* Lines 11 to 24k but 20, 21 and 24c: the adjustments line 24c's AGI test subtracts from line 9. */
const OTHER_ADJUSTMENTS = [
  "1.line.11",
  "1.line.12",
  "1.line.13",
  "1.line.14",
  "1.line.15",
  "1.line.16",
  "1.line.17",
  "1.line.18",
  "1.line.19a",
  "1.line.23",
  "1.line.24a",
  "1.line.24b",
  "1.line.24d",
  "1.line.24e",
  "1.line.24f",
  "1.line.24g",
  "1.line.24h",
  "1.line.24i",
  "1.line.24j",
  "1.line.24k",
] as const;

/*
 * Line 24c: line 8m when the adjusted gross income with the medals is not
 * more than the limit (::line-8m::b01, ::line-24c::b01). The adjustments are
 * never below 0, so total income (Form 1040 line 9) at or below the limit
 * settles it without them.
 */
function line24c(form: FormAccessor<Schedule1>, info: Schedule1FilingInfo) {
  const medals = roundDollars(info.olympicMedalsAndPrizes);
  if (medals === undefined || medals <= 0) return undefined;
  const circular =
    info.socialSecurityOnReturn === true ||
    FORMS_READING_LINE_25.some((formId) => info.mustFile?.[formId]?.value === true);
  if (circular) return unsupported(OLYMPIC_CIRCULAR);
  const totalIncome = form["form-1040.line.9"];
  if (typeof totalIncome !== "number") return undefined;
  if (totalIncome <= olympicAgiLimit(info.filingStatus)) return medals;
  if ((info.iraContributions ?? 0) > 0 || info.studentLoanInterestPaid !== undefined) {
    return unsupported(OLYMPIC_WITH_WORKSHEETS);
  }
  const adjustments = sum(...OTHER_ADJUSTMENTS.map((fieldId) => form[fieldId]));
  const excluded = olympicExclusion(medals, totalIncome - adjustments, info.filingStatus);
  return excluded > 0 ? excluded : undefined;
}

/*
 * The accessor reads a gap as blank, so lines 10, 25 and 26 ask these rules
 * again: a gap on line 1 or 7 is line 10's (sum() would add it as 0).
 */
export function partIGap(form: FormAccessor<Schedule1>, info: Schedule1FilingInfo) {
  return [line1(form, info), line7(form, info)].find(isUnsupported);
}

/* A gap on line 24b, 24c or 24k is line 25's and line 26's. */
export function line25Gap(form: FormAccessor<Schedule1>, info: Schedule1FilingInfo) {
  return [line24b(form, info), line24c(form, info), line24k(form, info)].find(isUnsupported);
}

/* Line 24k: Schedule K-1 (Form 1041) box 11 code A (irs-1041k1-inst-2025::sec::box-11-code-a-excess-deductions-on::b01). */
function line24k(_: unknown, info: Schedule1FilingInfo) {
  if (info.section67eGap) return unsupported(info.section67eGap);
  if (info.section67eWaits) return undefined;
  const amount = roundDollars(info.section67eDeductions);
  return amount !== undefined && amount !== 0 ? amount : undefined;
}

/* A stated amount above 0, whole dollars; blank otherwise. */
const stated = (amount: number | undefined) => {
  const rounded = roundDollars(amount);
  return rounded !== undefined && rounded > 0 ? rounded : undefined;
};

export function remainingBindings(): Bindings {
  return {
    "0.header.name": () => unsupported(HEADER_NAME_HELD),
    // irs-1040-inst-2025::sec::form-s-1099-k::b01, b02: "add the incorrect amounts together and enter the total".
    "0.header.form_1099k_error_amount": (_, info) => stated(info.form1099KAmountInError),
    "0.line.1": line1,
    "0.line.7_repaid_checkbox": (form, info) => (repaidOnLine7(form, info) ? true : undefined),
    "0.line.7_amount_repaid": (form, info) =>
      repaidOnLine7(form, info) ? roundDollars(info.unemploymentRepaid) : undefined,
    // ::line-8j::b01: "Activity not engaged in for profit income. See Pub. 525."
    "0.line.8j": (_, info) => stated(info.hobbyIncome),
    // ::line-8l::b01
    "0.line.8l": (_, info) => stated(info.personalPropertyRental),
    // ::line-8m::b01: "include the amount in box 3 of Form 1099-MISC on line 8m"; taxable or not.
    "0.line.8m": (_, info) => stated(info.olympicMedalsAndPrizes),
    // ::line-8q::b01: the taxable part, as Pub. 907 figures it.
    "0.line.8q": (_, info) => stated(info.ableTaxableDistributions),
    // ::line-8r::b01: "Enter the amount of scholarship and fellowship grants not reported on Form W-2."
    "0.line.8r": (_, info) => stated(info.scholarshipsNotOnW2),
    // ::line-8s::b01: the nontaxable payments on Form 1040 line 1a, "as a negative number"; line 9 subtracts it.
    "0.line.8s": (_, info) => stated(info.medicaidWaiverInW2Box1),
    // ::line-8t::b01, ::line-8u::b01: both parts; the W-2 part comes off Form 1040 line 1a.
    "0.line.8t": (_, info) => stated(info.nonqualifiedPension),
    "0.line.8u": (_, info) => stated(info.inmateWages),
    // ::line-8v::b01
    "0.line.8v": (_, info) => stated(info.digitalAssetIncome),
    "1.line.24b": line24b,
    "1.line.24c": line24c,
    // ::line-24g::b01: "Enter contributions by certain chaplains to section 403(b) plans (see Pub. 517)."
    "1.line.24g": (_, info) => stated(info.chaplain403bContributions),
    "1.line.24k": line24k,
    // ::line-24z::b01: "Leave line 24z blank." Blank by rule, the type too.
    "1.line.24z": () => undefined,
    "1.line.24z_type": () => undefined,
  };
}
