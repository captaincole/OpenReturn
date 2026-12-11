/* Form 2441 Part II helpers: whether the credit applies, earned income, the line 8 decimal. */

import { atLeast, numberOrBlank, roundDollars, stepsOf, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { communityWagesInLine1a } from "../1040/communityProperty.js";
import { line43ByOwner } from "../2555/results.js";
import type { Form8958FilingInfo } from "../8958/filingInfo.js";
import { filersOf, lineOfPerson } from "../schedule-se/copies.js";
import type { Form2441FilingInfo } from "./filingInfo.js";

/*
 * The other forms' lines that earned income reads (Form 1040, Schedule SE,
 * Schedule 1). Any form's accessor gives them, so FTB 3506 reads the same rule.
 */
export type OtherFormLines = { readonly [fieldId: string]: unknown };

/*
 * Line 8 table (irs-pub-503-2025::sec::randall-s-reduced-dollar-limit::b01):
 * 35% through $15,000 of AGI, one point less for each $2,000 or part over it,
 * and 20% over $43,000.
 */
const TOP_CREDIT_PERCENT = 35;
const BOTTOM_CREDIT_PERCENT = 20;
const TOP_PERCENT_AGI_LIMIT = 15_000;
const PERCENT_STEP_AGI = 2_000;

/* Lines 3 and 27 (irs-pub-503-2025::sec::dollar-limit::b01): the yearly dollar limit. */
const ONE_PERSON_EXPENSE_LIMIT = 3_000;
const TWO_OR_MORE_PERSONS_EXPENSE_LIMIT = 6_000;

/* Form 1040 line 1 without line 1e, which comes from line 26. */
const LINE_1_WITHOUT_BENEFITS = [
  "form-1040.line.1a",
  "form-1040.line.1b",
  "form-1040.line.1c",
  "form-1040.line.1d",
  "form-1040.line.1f",
  "form-1040.line.1g",
  "form-1040.line.1h_amount",
];

export const DEEMED_INCOME =
  "Deemed earned income of $250 or $500 a month for a spouse who was a student or disabled (line B) is not modeled.";
const JOINT_OTHER_EARNED_INCOME =
  "On a joint return only W-2 wages and line 1h disability pensions are split by spouse; another Form 1040 line 1 amount is not.";
const JOINT_W2_LINE_1A_MISMATCH =
  "On a joint return the spouses' W-2 wages do not equal Form 1040 line 1a (e.g., an unattributable nonqualified pension, inmate wages, or Form 2106 excess reimbursement).";

/* The line 8 table's percent for an AGI (line 7). */
export function creditPercent(agi: number): number {
  const steps = stepsOf(atLeast(0, agi - TOP_PERCENT_AGI_LIMIT), PERCENT_STEP_AGI);
  return Math.max(BOTTOM_CREDIT_PERCENT, TOP_CREDIT_PERCENT - steps);
}

/* The dollar limit for the qualifying persons on line 2. */
export function expenseLimit(personCount: number): number {
  return personCount > 1 ? TWO_OR_MORE_PERSONS_EXPENSE_LIMIT : ONE_PERSON_EXPENSE_LIMIT;
}

/* Line 2 column (d), every qualifying person: line 3 and line 30. */
export function expensesPaid(info: Form2441FilingInfo): number {
  return sum(
    ...(info.dependentCarePersons ?? []).map((person) => roundDollars(person.expensesPaid)),
  );
}

/* Part III applies with W-2 box 10, partnership K-1 box 13 code O, or grace-period carryover benefits. */
export function hasBenefits(info: Form2441FilingInfo): boolean {
  return (
    (info.dependentCareBenefits ?? 0) > 0 ||
    (info.dependentCareOwnBusinessBenefits ?? 0) > 0 ||
    (info.dependentCareGracePeriodCarryover ?? 0) > 0
  );
}

/*
 * Part II applies with a qualifying person's expenses. Married filing
 * separately takes the credit only when treated as unmarried (line A,
 * irs-2441-inst-2025::sec::married-persons-filing-separately::b01). Undefined while an answer waits.
 */
export function claimsCredit(info: Form2441FilingInfo): boolean | undefined {
  const hasExpenses = (info.dependentCarePersons ?? []).some((person) => person.expensesPaid > 0);
  if (!hasExpenses) return false;
  if (info.filingStatus === undefined) return undefined;
  if (info.filingStatus !== "married_filing_separately") return true;
  return info.dependentCareMfsTreatedAsUnmarried;
}

export interface EarnedIncome {
  yours: number;
  spouse: number;
}

/*
 * Lines 4 and 5 (irs-2441-inst-2025::sec::lines-4-and-5::b01): Form 1040 line 1z,
 * plus net earnings from self-employment (Schedule SE lines 3 and 4b, less
 * Schedule 1 line 15), plus a statutory employee's Schedule C line 1
 * (::lines-4-and-5::b02, statutoryEmployees.ts). Form 2441 adds the elected
 * nontaxable combat pay (household.ts withCombatPay) and subtracts Form 2555
 * line 43 (lessForeignExclusion); FTB 3506 reads this without either.
 */
export function earnedIncome(
  form: OtherFormLines,
  info: Form2441FilingInfo,
): EarnedIncome | Unsupported | undefined {
  return earnedIncomeFrom(form, info, numberOrBlank(form["form-1040.line.1z"]));
}

/*
 * MANUAL EDIT: lines 18 and 19 leave out dependent care benefits
 * (irs-2441-inst-2025::sec::line-18::b01): line 1z less line 1e, the taxable
 * benefits. Summed line by line, as line 1z would loop back through line 26.
 */
export function earnedIncomeWithoutBenefits(
  form: OtherFormLines,
  info: Form2441FilingInfo,
): EarnedIncome | Unsupported | undefined {
  return earnedIncomeFrom(form, info, sum(...LINE_1_WITHOUT_BENEFITS.map((id) => form[id])));
}

/*
 * MANUAL EDIT: Form 2441's lines 4, 5, 18 and 19 take line 1z "minus any amount
 * ... Excluded as foreign earned income (including any housing exclusion) on
 * Form 2555, line 43" (irs-2441-inst-2025::sec::lines-4-and-5::b01, ::line-18::b01),
 * each person's own form. FTB 3506 does not call this: California taxes the
 * excluded income (ftb-pub-1031-2025::sec::foreign-tax-credit-or-foreign-earned::b01).
 */
export function lessForeignExclusion(
  income: EarnedIncome | Unsupported | undefined,
  info: Form2441FilingInfo,
): EarnedIncome | Unsupported | undefined {
  if (income === undefined || "unsupported" in income) return income;
  const excluded = line43ByOwner(info);
  if (excluded === undefined || "unsupported" in excluded) return excluded;
  if (info.filingStatus !== "married_filing_jointly") {
    const yours = income.yours - excluded.taxpayer;
    return { yours, spouse: yours };
  }
  return { yours: income.yours - excluded.taxpayer, spouse: income.spouse - excluded.spouse };
}

/*
 * "Disregard community property laws when you figure earned income for this
 * credit" (irs-pub-503-2025::sec::earned-income-limit::b02): on a separate
 * return with Form 8958, line 1 less the partner's or spouse's wages that line
 * 1a holds (1040/communityProperty.ts), so the filer's own wages count in full.
 */
function earnedIncomeFrom(
  form: OtherFormLines,
  info: Form2441FilingInfo & Pick<Form8958FilingInfo, "form8958Shares">,
  line1: number | undefined,
): EarnedIncome | Unsupported | undefined {
  if (line1 === undefined || info.filingStatus === undefined) return undefined;
  if (info.filingStatus !== "married_filing_jointly") {
    const selfEmployment = selfEmploymentEarnings(form, info);
    if (selfEmployment === undefined) return undefined;
    // MANUAL EDIT: a statutory employee's Schedule C line 1 (::lines-4-and-5::b02); off line 1z.
    const yours =
      line1 -
      communityWagesInLine1a(info) +
      selfEmployment +
      (info.dependentCareStatutoryEmployee?.taxpayerLine1 ?? 0);
    return { yours, spouse: yours };
  }
  return jointEarnedIncome(form, info, line1);
}

/*
 * MANUAL EDIT: Schedule SE line 3 less Schedule 1 line 15; with no Schedule SE,
 * the Schedule C profit or loss on Schedule 1 line 3, even under $400
 * (irs-pub-503-2025::sec::earned-income-limit::b02), and a loss reduces earned
 * income (irs-2441-inst-2025::sec::lines-4-and-5::b02). Undefined while either waits.
 */
function selfEmploymentEarnings(
  form: OtherFormLines,
  info: Form2441FilingInfo,
): number | undefined {
  const scheduleSE = numberOrBlank(form["schedule-se.0.line.3"]);
  /*
   * MANUAL EDIT: "If you use either optional method ... the total of the amounts
   * shown on Schedule SE (Form 1040), lines 3 and 4b"; church employee income,
   * also in line 1z, is not added again (irs-2441-inst-2025::sec::lines-4-and-5::b01).
   * Line 4c is a number whenever Part I is filled, line 3 blank or not.
   */
  if (scheduleSE !== undefined || numberOrBlank(form["schedule-se.0.line.4c"]) !== undefined) {
    return sum(scheduleSE, form["schedule-se.0.line.4b"]) - sum(form["schedule-1.1.line.15"]);
  }
  if (info.hasBusiness !== true && info.hasFarm !== true) return 0;
  if (info.qbiScheduleSEFiled !== false) return undefined;
  // MANUAL EDIT: a farm's Schedule F line 34 (Schedule 1 line 6) is self-employment earnings too.
  const line3 = numberOrBlank(form["schedule-1.0.line.3"]);
  const line6 = numberOrBlank(form["schedule-1.0.line.6"]);
  // MANUAL EDIT: a statutory employee's net profit is on line 3, never on Schedule SE (statutoryEmployees.ts).
  const statutory = info.dependentCareStatutoryEmployee;
  if (
    (info.hasBusiness === true && line3 === undefined) ||
    (info.hasFarm === true && line6 === undefined) ||
    (statutory !== undefined && statutory.netProfit === undefined)
  ) {
    return undefined;
  }
  return sum(line3, line6) - sum(statutory?.netProfit);
}

/*
 * Each spouse's own earned income: their W-2 wages and line 1h disability pensions.
 * MANUAL EDIT: line 1z must equal line 1a plus the disability pensions, so
 * taxable dependent care benefits (line 1e, from line 26) or a corrective
 * distribution on line 1h make lines 4 and 5 unsupported on a joint return.
 * MANUAL EDIT: "figure your and your spouse's earned income separately"
 * (irs-2441-inst-2025::sec::lines-4-and-5::b01). With every business the
 * taxpayer's, the self-employment earnings (selfEmploymentEarnings, a loss
 * too: ::lines-4-and-5::b02) are the taxpayer's; with a spouse's business,
 * each person's own Schedule SE or business (personSelfEmployment).
 */
function jointEarnedIncome(
  form: OtherFormLines,
  info: Form2441FilingInfo,
  line1: number,
): EarnedIncome | Unsupported | undefined {
  const studentOrDisabled = info.dependentCareStudentOrDisabledSpouse;
  if (studentOrDisabled === undefined) return undefined;
  if (studentOrDisabled) return unsupported(DEEMED_INCOME);
  const spouseBusiness = info.dependentCareSpouseHasBusiness === true;
  const selfEmployment = spouseBusiness
    ? personSelfEmployment(form, info, "taxpayer")
    : selfEmploymentEarnings(form, info);
  const spouseSelfEmployment = spouseBusiness ? personSelfEmployment(form, info, "spouse") : 0;
  if (selfEmployment === undefined || spouseSelfEmployment === undefined) return undefined;
  const pensions = roundDollars(
    sum(info.dependentCareTaxpayerDisabilityWages, info.dependentCareSpouseDisabilityWages),
  );
  if (line1 !== sum(form["form-1040.line.1a"], pensions)) {
    return unsupported(JOINT_OTHER_EARNED_INCOME);
  }
  const amounts = [
    info.dependentCareTaxpayerW2Wages,
    info.dependentCareTaxpayerDisabilityWages,
    info.dependentCareSpouseW2Wages,
    info.dependentCareSpouseDisabilityWages,
  ];
  if (amounts.includes(undefined)) return undefined;
  const [yourWages, yourPensions, spouseWages, spousePensions] = amounts;
  if (roundDollars(sum(yourWages, spouseWages)) !== sum(form["form-1040.line.1a"])) {
    return unsupported(JOINT_W2_LINE_1A_MISMATCH);
  }
  return {
    yours: roundDollars(sum(yourWages, yourPensions)) + selfEmployment,
    spouse: roundDollars(sum(spouseWages, spousePensions)) + spouseSelfEmployment,
  };
}

/*
 * One spouse's self-employment earnings on a joint return where the spouse
 * has a business: the person's own Schedule SE line 3 (and 4b) less its line
 * 13 (irs-2441-inst-2025::sec::lines-4-and-5::b01), or with no Schedule SE the
 * person's Schedule C line 31 and Schedule F line 34, a loss too (::b02).
 * Undefined while Schedule SE or a line waits.
 */
function personSelfEmployment(
  form: OtherFormLines,
  info: Form2441FilingInfo,
  owner: "taxpayer" | "spouse",
): number | undefined {
  if (info.mustFile?.["schedule-se"]?.value === undefined) return undefined;
  const person = info.scheduleSEPeople?.find((each) => each.owner === owner);
  if (person === undefined) return 0;
  if (filersOf(info).includes(person)) {
    const line = (field: "0.line.3" | "0.line.4b" | "0.line.4c" | "0.line.13") =>
      numberOrBlank(lineOfPerson(form, info, owner, field));
    if (line("0.line.3") === undefined && line("0.line.4c") === undefined) return undefined;
    return sum(line("0.line.3"), line("0.line.4b")) - sum(line("0.line.13"));
  }
  if (person.scheduleCNetProfitWaits || person.farmNetProfitWaits || person.farmNetProfitGap) {
    return undefined;
  }
  return roundDollars(person.scheduleCNetProfit ?? 0) + roundDollars(person.farmNetProfit ?? 0);
}
