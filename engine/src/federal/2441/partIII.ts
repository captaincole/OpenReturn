/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

/*
 * Form 2441 Part III, lines 12 to 31: dependent care benefits. The part is
 * completed only with benefits (irs-2441-inst-2025::sec::purpose-of-form::b01);
 * with none, every line stays blank.
 */

import type { BindingFn, FormAccessor } from "../../defineForm.js";
import { DEPENDENT_CARE_KEYS } from "../../facts/index.js";
import { atLeast, roundDollars, roundToPlaces, sum } from "../../money.js";
import { askAgain, unsupported, type Unsupported } from "../../types.js";
import type { Form2441FilingInfo } from "./filingInfo.js";
import { BARRED_SPLIT_GAP, withCombatPay } from "./household.js";
import {
  claimsCredit,
  earnedIncomeWithoutBenefits,
  expenseLimit,
  expensesPaid,
  hasBenefits,
  lessForeignExclusion,
} from "./lines.js";
import type { Form2441 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form2441]: BindingFn<Form2441, Form2441FilingInfo, K> }>;
type Form = FormAccessor<Form2441>;

/*
 * Lines 18 and 19: earned income without the benefits, less Form 2555 line 43
 * (line-18::b01), with each person's nontaxable combat pay elected when the
 * other earned income is under line 17 (household.ts withCombatPay).
 */
function earnedIncomeLine18(form: Form, info: Form2441FilingInfo) {
  const income = lessForeignExclusion(earnedIncomeWithoutBenefits(form, info), info);
  if (income === undefined || "unsupported" in income) return income;
  const line17 = form["1.line.17_smaller_line_15_16"];
  const joint = info.filingStatus === "married_filing_jointly";
  return withCombatPay(income, info.dependentCareCombatPay, line17, joint);
}

/* Line 21 (irs-2441-inst-2025::sec::line-21::b01): the most a plan can exclude. */
const EXCLUSION_LIMIT = 5_000;
const MFS_SPOUSE_INCOME_EXCLUSION_LIMIT = 2_500;

const BENEFITS_IN_WAGES =
  "W-2 box 10 benefits over the plan's exclusion limit are not modeled: the excess is also in box 1 wages, and line 12 leaves it out.";
const PLAN_LIMIT_OF_SEVERAL_PLANS =
  "A plan limit under $5,000 with box 10 on two or more W-2s is not modeled: one limit fact cannot describe each employer's plan.";
const TAXABLE_BENEFITS_IN_COLUMN_D =
  "With taxable benefits (line 26), column (d) leaves out only the benefits on line 28, and the qualifying-person facts record expenses net of all benefits.";
const COSTS_OVER_LINE_16 =
  "The qualifying persons' expenses plus the benefits exceed the whole cost of care. Check each amount, including cents.";
export const SPOUSE_EARNED_INCOME =
  "Married filing separately and not treated as unmarried: the spouse's earned income (line 19) has no fact.";

function partIII<T>(info: Form2441FilingInfo, line: () => T): T | undefined {
  return hasBenefits(info) ? line() : undefined;
}

/* Lines 27 to 31 also need the credit in Part II (irs-2441-inst-2025::sec::lines-27-through-31::b01). */
function creditLines<T>(info: Form2441FilingInfo, line: () => T): T | undefined {
  return hasBenefits(info) && claimsCredit(info) === true ? line() : undefined;
}

/* The lines' values, or undefined while any line is blank. */
function filledLines(...values: unknown[]): number[] | undefined {
  return values.every((value) => typeof value === "number") ? (values as number[]) : undefined;
}

/*
 * MANUAL EDIT: line 21 (irs-2441-inst-2025::sec::line-21::b01) names one plan's
 * limit, capped at $5,000. With box 10 on two or more W-2s (two plans), one
 * limit fact under $5,000 cannot say which plan it is, so it is unsupported.
 */
function planLimit(info: Form2441FilingInfo): number | Unsupported | undefined {
  const limit = roundDollars(info.dependentCarePlanExclusionLimit);
  if (limit === undefined) return undefined;
  if (limit >= EXCLUSION_LIMIT) return EXCLUSION_LIMIT;
  const plans =
    (info.dependentCareBenefitsByW2 ?? []).length +
    ((info.dependentCareOwnBusinessBenefits ?? 0) > 0 ? 1 : 0);
  return plans > 1 ? unsupported(PLAN_LIMIT_OF_SEVERAL_PLANS) : limit;
}

/*
 * MANUAL EDIT: line 12 (irs-2441-inst-2025::sec::line-12::b01) reads W-2 box 10
 * and partnership K-1 (1065) box 13 code O benefits. Each employer puts its
 * box 10 over its plan's limit in box 1 (irs-pub-503-2025::sec::dependent-care-benefits::b03),
 * so each W-2 is tested on its own; the total over $5,000 is line 21's to cap.
 */
export function benefitsReceived(info: Form2441FilingInfo): number | Unsupported {
  const limit = planLimit(info) ?? EXCLUSION_LIMIT;
  if (typeof limit !== "number") return limit;
  const overLimit = (info.dependentCareBenefitsByW2 ?? []).some((box10) => box10 > limit);
  return overLimit ? unsupported(BENEFITS_IN_WAGES) : roundDollars(info.dependentCareBenefits ?? 0);
}

/* MANUAL EDIT: line 19 (irs-2441-inst-2025::sec::line-19::b01): MFS takes line 18 only when treated as unmarried. */
function line19(form: Form, info: Form2441FilingInfo): number | Unsupported | undefined {
  if (info.filingStatus === "married_filing_separately") {
    const unmarried = info.dependentCareMfsTreatedAsUnmarried;
    if (unmarried === undefined) return undefined;
    return unmarried ? form["1.line.18_earned_income"] : unsupported(SPOUSE_EARNED_INCOME);
  }
  const income = earnedIncomeLine18(form, info);
  if (income === undefined || "unsupported" in income) return income;
  return income.spouse;
}

/*
 * MANUAL EDIT: line 21 is $2,500 when MFS enters the spouse's earned income on
 * line 19 (the form's text), else $5,000; no more than the plan allows.
 */
export function maximumExclusion(info: Form2441FilingInfo): number | Unsupported | undefined {
  const limit = planLimit(info);
  if (limit === undefined || typeof limit !== "number") return limit;
  if (info.filingStatus === undefined) return undefined;
  if (info.filingStatus !== "married_filing_separately") return limit;
  const unmarried = info.dependentCareMfsTreatedAsUnmarried;
  if (unmarried === undefined) return undefined;
  return unmarried ? limit : Math.min(MFS_SPOUSE_INCOME_EXCLUSION_LIMIT, limit);
}

/* MANUAL EDIT: line 25: with "No" on line 22, the smaller of 20 and 21; else that less line 24. */
function line25(form: Form): number | undefined {
  const lines = filledLines(
    form["1.line.20_smallest_line_17_19"],
    form["1.line.21_maximum_exclusion"],
    form["1.line.24_deductible_benefits"],
  );
  if (lines === undefined) return undefined;
  const [line20, line21, line24] = lines;
  const smaller = Math.min(line20, line21);
  return form["1.line.22_no"] === true ? smaller : atLeast(0, smaller - line24);
}

/* Lines 12 to 17. */
function benefitBindings(): Bindings {
  return {
    "1.line.12_benefits_received": (_, info) => partIII(info, () => benefitsReceived(info)),
    "1.line.13_grace_period_carryover": (_, info) =>
      partIII(info, () => roundDollars(info.dependentCareGracePeriodCarryover)),
    "1.line.14_forfeited_or_carried_forward": (_, info) =>
      partIII(info, () => roundDollars(info.dependentCareBenefitsForfeited)),
    "1.line.15_combined_benefits": (form) => {
      const lines = filledLines(
        form["1.line.12_benefits_received"],
        form["1.line.13_grace_period_carryover"],
        form["1.line.14_forfeited_or_carried_forward"],
      );
      if (lines === undefined) return undefined;
      const [line12Amount, line13, line14] = lines;
      return line12Amount + line13 - line14;
    },
    "1.line.16_qualified_expenses": (_, info) =>
      partIII(info, () => roundDollars(info.dependentCareExpensesIncurred)),
    "1.line.17_smaller_line_15_16": (form) => {
      const lines = filledLines(
        form["1.line.15_combined_benefits"],
        form["1.line.16_qualified_expenses"],
      );
      return lines === undefined ? undefined : Math.min(...lines);
    },
  };
}

/* Lines 18 to 26. */
function exclusionBindings(): Bindings {
  return {
    "1.line.18_earned_income": (form, info) =>
      partIII(info, () => {
        const income = earnedIncomeLine18(form, info);
        if (income === undefined || "unsupported" in income) return income;
        return income.yours;
      }),
    "1.line.19_spouse_earned_income": (form, info) => partIII(info, () => line19(form, info)),
    "1.line.20_smallest_line_17_19": (form) => {
      const lines = filledLines(
        form["1.line.17_smaller_line_15_16"],
        form["1.line.18_earned_income"],
        form["1.line.19_spouse_earned_income"],
      );
      return lines === undefined ? undefined : atLeast(0, Math.min(...lines));
    },
    "1.line.21_maximum_exclusion": (_, info) => partIII(info, () => maximumExclusion(info)),
    // MANUAL EDIT: line 22 reads partnership K-1 (1065) box 13 code O benefits from own business.
    "1.line.22_no": (_, info) =>
      partIII(info, () => roundDollars(info.dependentCareOwnBusinessBenefits ?? 0) <= 0),
    "1.line.22_yes": (_, info) =>
      partIII(info, () => roundDollars(info.dependentCareOwnBusinessBenefits ?? 0) > 0),
    "1.line.22_amount": (_, info) =>
      partIII(info, () => roundDollars(info.dependentCareOwnBusinessBenefits ?? 0)),
    "1.line.23_line_15_minus_22": (form) => {
      const lines = filledLines(form["1.line.15_combined_benefits"], form["1.line.22_amount"]);
      return lines === undefined ? undefined : lines[0] - lines[1];
    },
    "1.line.24_deductible_benefits": (form) => {
      const lines = filledLines(
        form["1.line.20_smallest_line_17_19"],
        form["1.line.21_maximum_exclusion"],
        form["1.line.22_amount"],
      );
      return lines === undefined ? undefined : Math.min(...lines);
    },
    "1.line.25_excluded_benefits": (form) => line25(form),
    "1.line.26_taxable_benefits": (form) => {
      const lines = filledLines(
        form["1.line.23_line_15_minus_22"],
        form["1.line.25_excluded_benefits"],
      );
      return lines === undefined ? undefined : atLeast(0, lines[0] - lines[1]);
    },
  };
}

/*
 * MANUAL EDIT: line 16 is the whole cost of the 2025 care, whoever paid it
 * (irs-2441-inst-2025::sec::line-16::b01), and line 30 leaves out "any benefits
 * shown on line 28" (::line-2::b03). Compare the actual costs in cents.
 * When all the benefits qualify, use the amounts behind lines 12 to 14:
 * rounding each line can put a valid total over line 16 or hide an overlap.
 * When a limit applies, count only the part on line 28.
 */
function costsOverLine16(form: Form, info: Form2441FilingInfo): boolean {
  const lines = filledLines(
    form["1.line.15_combined_benefits"],
    form["1.line.16_qualified_expenses"],
    form["1.line.28_add_lines_24_25"],
    form["1.line.29_line_27_minus_28"],
    info.dependentCareExpensesIncurred,
    info.dependentCareGracePeriodCarryover,
    info.dependentCareBenefitsForfeited,
  );
  if (lines === undefined || info.dependentCareBarredSplitGap === true) return false;
  const [line15, line16, line28, line29, incurred, carryover, forfeited] = lines;
  // Past the credit stop, only excess benefits that line 26 taxes need checking.
  if (line29 <= 0 && line15 <= line16) return false;
  const used = sum(info.dependentCareBenefits, carryover) - forfeited;
  const benefits = line28 === line15 ? used : Math.min(line28, used);
  const paid = (info.dependentCarePersons ?? []).map((person) => person.expensesPaid);
  /*
   * 2025 Form 1040 instructions, p. 23: 50 cents rounds up. A positive payment
   * stated in whole dollars can be 50 cents high, the total at most 49 cents
   * low. A stated zero cannot be high. Keep cents and known benefits exact.
   */
  const roundedPayments = paid.filter((cost) => cost > 0 && Number.isInteger(cost)).length;
  const allowance = roundedPayments * 0.5 + (Number.isInteger(incurred) ? 0.49 : 0);
  return roundToPlaces(sum(...paid) + benefits - incurred, 2) > allowance;
}

/* Lines 27 to 31: the credit's expense limit after excluded benefits. */
function creditLimitBindings(): Bindings {
  return {
    "1.line.27_expense_limit": (_, info) =>
      creditLines(info, () => expenseLimit((info.dependentCarePersons ?? []).length)),
    "1.line.28_add_lines_24_25": (form, info) =>
      creditLines(info, () => {
        const lines = filledLines(
          form["1.line.24_deductible_benefits"],
          form["1.line.25_excluded_benefits"],
        );
        return lines === undefined ? undefined : lines[0] + lines[1];
      }),
    // MANUAL EDIT: "If zero or less, stop. You can't take the credit": 0 here, lines 30 and 31 blank.
    "1.line.29_line_27_minus_28": (form) => {
      const lines = filledLines(form["1.line.27_expense_limit"], form["1.line.28_add_lines_24_25"]);
      return lines === undefined ? undefined : atLeast(0, lines[0] - lines[1]);
    },
    /*
     * MANUAL EDIT: column (d) leaves out the benefits on line 28 (irs-2441-inst-2025::sec::line-2::b03).
     * The person facts are net of all benefits, which is the same only while line 26 is 0.
     */
    "1.line.30_line_2_col_d_total": (form, info) => {
      const line29 = form["1.line.29_line_27_minus_28"];
      if (line29 === undefined) return undefined;
      if (costsOverLine16(form, info)) {
        const keys = (info.dependentCarePersons ?? []).map((each) => each.factKey);
        return askAgain(COSTS_OVER_LINE_16, [...keys, DEPENDENT_CARE_KEYS.expensesIncurred]);
      }
      if (line29 <= 0) return undefined;
      const line26 = form["1.line.26_taxable_benefits"];
      if (typeof line26 === "number" && line26 > 0)
        return unsupported(TAXABLE_BENEFITS_IN_COLUMN_D);
      if (info.dependentCareBarredSplitGap === true) return unsupported(BARRED_SPLIT_GAP);
      // 2025 Form 2441, line 30: "add the amounts in column (d)" as printed, just like line 3.
      return expensesPaid(info);
    },
    "1.line.31_smaller_line_29_30": (form) => {
      const lines = filledLines(
        form["1.line.29_line_27_minus_28"],
        form["1.line.30_line_2_col_d_total"],
      );
      return lines === undefined ? undefined : Math.min(...lines);
    },
  };
}

export function partIIIBindings(): Bindings {
  return { ...benefitBindings(), ...exclusionBindings(), ...creditLimitBindings() };
}
