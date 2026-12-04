/*
 * The amounts Form 2210 takes from the rest of the return: Part I lines 1, 2,
 * 3 and 6, and Schedule AI column (d), the whole year. Every read is a full
 * field id, so any form's accessor works.
 */

import { valueOrGap } from "../../defineForm.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { isUnsupported } from "../../lineAmount.js";
import { atLeast, numberOrBlank, sum } from "../../money.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import { netLongTermGain } from "../1040/qdcgInputs.js";
import { NOT_DISTRIBUTION_TAX_FIELDS } from "../5329/taxTotals.js";
import {
  files8689,
  FORM_8689_LINE_41_ID,
  FORM_8689_LINE_46_ID,
  usviCreditOf,
} from "../8689/results.js";
import { line13zFarmland } from "../schedule-3/partTwo.js";
import { householdEmploymentTaxesWait } from "../schedule-h/results.js";
import { filersOf } from "../schedule-se/copies.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import type { SelfEmploymentColumn } from "./scheduleAIPartII.js";

export type ReturnAccessor = { readonly [fieldId: string]: unknown };

/* Part I line 2: the Schedule 2 lines irs-2210-inst-2025::sec::line-2::b01 lists, except line 9. */
export const LINE_2_SCHEDULE_2_LINES = [
  "schedule-2.0.line.4_self_employment_tax",
  /*
   * "Line 8 (additional tax on distributions only)": line 8 less the Form 5329
   * taxes on excess contributions and excess accumulation
   * (NOT_DISTRIBUTION_TAX_FIELDS). They are read from the first Form 5329,
   * so a joint return whose second form has one of them is overstated (5329 QUESTIONS.md).
   */
  "schedule-2.0.line.8_additional_tax_iras_tax_favored_accounts",
  "schedule-2.0.line.11_additional_medicare_tax",
  "schedule-2.0.line.12_net_investment_income_tax",
  "schedule-2.0.line.14_interest_tax_installment_residential_lots",
  "schedule-2.0.line.15_interest_deferred_tax_installment_sales",
  "schedule-2.0.line.16_recapture_low_income_housing_credit",
  "schedule-2.1.line.17a_recapture_other_credits_amount",
  "schedule-2.1.line.17c_additional_tax_hsa_distributions",
  "schedule-2.1.line.17d_additional_tax_hsa_ineligible_individual",
  "schedule-2.1.line.17e_additional_tax_archer_msa_distributions",
  "schedule-2.1.line.17f_additional_tax_medicare_advantage_msa_distributions",
  "schedule-2.1.line.17g_recapture_charitable_contribution_fractional_interest",
  "schedule-2.1.line.17h_income_nonqualified_deferred_compensation_409a",
  "schedule-2.1.line.17i_compensation_nonqualified_deferred_compensation_457a",
  "schedule-2.1.line.17j_section_72m5_excess_benefits_tax",
  "schedule-2.1.line.17l_tax_accumulation_distribution_trusts",
  "schedule-2.1.line.17z_other_taxes_amount",
  "schedule-2.1.line.19_recapture_net_epe_form4255_line1d",
] as const;

export const HOUSEHOLD_EMPLOYMENT_TAXES = "schedule-2.0.line.9_household_employment_taxes";
export const SELF_EMPLOYMENT_TAX = "schedule-2.0.line.4_self_employment_tax";

/*
 * Part I line 3 (irs-2210-inst-2025::sec::line-3::b01): EIC, the additional
 * child tax credit, the refundable American opportunity credit, the refundable
 * adoption credit, the premium tax credit, the credit for tax on fuels and the
 * section 1341 credit.
 */
export const LINE_3_REFUNDABLE_CREDITS = [
  "form-1040.line.27a",
  "form-1040.line.28",
  "form-1040.line.29",
  "form-1040.line.30",
  "schedule-3.0.line.9",
  "schedule-3.0.line.12",
  "schedule-3.0.line.13b",
] as const;

/* Schedule 3 lines 13a, 13c, 13d and 13z: the line 3 list neither names nor excludes them. */
export const LINE_3_UNNAMED_PAYMENTS = [
  "schedule-3.0.line.13a",
  "schedule-3.0.line.13c",
  "schedule-3.0.line.13d",
] as const;
const SCHEDULE_3_LINE_13Z = "schedule-3.0.line.13z_amount";

const hasAmount = (form: ReturnAccessor, id: string) => (numberOrBlank(form[id]) ?? 0) !== 0;

/*
 * The credit for U.S. tax paid to the USVI, Form 8689 lines 41 and 46, which
 * Schedule 3 line 13z holds (federal/8689/results.ts). Line 6: "To take the
 * credit, you must complete Form 8689 ... You can include that credit here"
 * (irs-2210-inst-2025::sec::line-6::b01; Form 2210-F line 8,
 * irs-2210f-inst-2025::sec::line-8::b01). Including it only lowers the
 * penalty, so the engine includes it. 0 without Form 8689.
 */
const usviCredit = (form: ReturnAccessor) =>
  sum(form[FORM_8689_LINE_41_ID], form[FORM_8689_LINE_46_ID]);

/*
 * Line 13z with the Form 8689 credit and the 1062NL part taken out (line 3
 * adds the section 1062 part from its own answer): an amount the instructions do not name.
 */
const otherLine13z = (form: ReturnAccessor, info: BaseFilingInfo) =>
  sum(form[SCHEDULE_3_LINE_13Z]) - usviCredit(form) - sum(line13zFarmland(info));

/*
 * What Part I needs from the return; undefined while Form 1040 line 22 or 25d
 * waits, while Schedule H's total (Schedule 2 line 9, irs-2210-inst-2025::sec::line-2::b01) waits,
 * while Form 1040 line 33 waits (line 27a or 28 is not final, 1040/payments.ts),
 * or while Form 8689 files and its credit waits. A gap in any of them is partIGap's.
 */
export interface PartIReturnAmounts {
  taxAfterCredits: number;
  otherTaxesWithoutHousehold: number;
  householdEmploymentTaxes: number;
  refundableCredits: number;
  incomeTaxWithheld: number;
  withholding: number;
}

function partIWaits(form: ReturnAccessor, info: BaseFilingInfo): boolean {
  return (
    numberOrBlank(form["form-1040.line.22"]) === undefined ||
    numberOrBlank(form["form-1040.line.25d"]) === undefined ||
    numberOrBlank(form["form-1040.line.33"]) === undefined ||
    householdEmploymentTaxesWait(form) ||
    (files8689(info) && usviCreditOf(form, info) === undefined)
  );
}

export function partIReturnAmounts(
  form: ReturnAccessor,
  info: BaseFilingInfo,
): PartIReturnAmounts | undefined {
  if (partIWaits(form, info)) return undefined;
  const line25d = sum(form["form-1040.line.25d"]);
  return {
    taxAfterCredits: sum(form["form-1040.line.22"]),
    otherTaxesWithoutHousehold:
      sum(...LINE_2_SCHEDULE_2_LINES.map((id) => form[id])) -
      sum(...NOT_DISTRIBUTION_TAX_FIELDS.map((id) => form[id])),
    householdEmploymentTaxes: sum(form[HOUSEHOLD_EMPLOYMENT_TAXES]),
    refundableCredits: sum(...LINE_3_REFUNDABLE_CREDITS.map((id) => form[id])),
    incomeTaxWithheld: line25d,
    /*
     * Line 6: Form 1040 line 25d, Schedule 3 line 11 and the Form 8689 credit
     * (irs-2210-inst-2025::sec::line-6::b01).
     */
    withholding: line25d + sum(form["schedule-3.0.line.11"], usviCredit(form)),
  };
}

/*
 * Every amount Part I reads from another form. Form 1040 line 32 holds the
 * gap of line 27a or 28 and of Schedule 3 line 15 (a net premium tax credit
 * with no Schedule 3), which lines 27a and 28 themselves leave blank.
 */
const PART_I_READS = [
  "form-1040.line.22",
  "form-1040.line.25d",
  "form-1040.line.32",
  ...LINE_2_SCHEDULE_2_LINES,
  HOUSEHOLD_EMPLOYMENT_TAXES,
  ...NOT_DISTRIBUTION_TAX_FIELDS,
  ...LINE_3_REFUNDABLE_CREDITS,
  "schedule-3.0.line.11",
  FORM_8689_LINE_41_ID,
  FORM_8689_LINE_46_ID,
  ...LINE_3_UNNAMED_PAYMENTS,
  SCHEDULE_3_LINE_13Z,
];

/* The first amount Part I reads that the engine cannot compute, with its reason. */
function readGap(form: ReturnAccessor): string | undefined {
  for (const id of PART_I_READS) {
    const value = valueOrGap(form, id);
    if (isUnsupported(value))
      return `${id} is not computed (${value.reason}), and Form 2210 Part I adds it.`;
  }
  return undefined;
}

/*
 * Why Part I cannot be figured, or undefined. Form 2210-F reads the same lines
 * (its lines 1, 2, 4 and 8 list the same amounts; irs-2210f-inst-2025::sec::line-2::b01,
 * line-4::b01, line-8::b01), so it reads the same gaps.
 */
export function partIGap(form: ReturnAccessor, info: BaseFilingInfo): string | undefined {
  const gap = readGap(form);
  if (gap) return gap;
  if (LINE_3_UNNAMED_PAYMENTS.some((id) => hasAmount(form, id)) || otherLine13z(form, info) !== 0) {
    return "Schedule 3 line 13a, 13c, 13d or 13z has an amount, and the Form 2210 line 3 (Form 2210-F line 4) instructions do not say whether it counts as a refundable credit.";
  }
  return undefined;
}

/* Schedule AI column (d): the year on the return (line 1 AGI through line 30). */
export interface YearColumnAmounts {
  adjustedGrossIncome: number;
  itemizedDeductions: number;
  qbiDeduction: number;
  qualifiedDividends: number;
  netCapitalGain: number;
  /* Part of line 16: the alternative minimum tax (scheduleAIInputs.ts adds the rest). */
  alternativeMinimumTax: number;
  /* Line 18 without Part I line 3: the nonrefundable credits Form 1040 line 22 used. */
  nonrefundableCredits: number;
  /* Lines 28 and 30: the first Schedule SE filer's (copy 0, the taxpayer's on a joint return). */
  selfEmploymentNetEarnings: number;
  socialSecurityWages: number;
  /* The other spouse's, when both spouses file Schedule SE (copies.ts). */
  spouseSelfEmployment?: SelfEmploymentColumn;
}

type ScheduleSEInfo = Form1040FilingInfo & Pick<ScheduleSEFilingInfo, "scheduleSEPeople">;

/*
 * Line 30: the year's wages subject to social security tax, Schedule SE line
 * 8d; with line 8a of $176,100 or more Schedule SE skips line 8d, and line 8a
 * is the amount (irs-2210-face-2025::sec::face-part-ii-2::b01).
 */
const wagesOf = (line8d: unknown, line8a: unknown) => sum(numberOrBlank(line8d) ?? line8a);

/*
 * The second Schedule SE's lines 28 and 30: "complete a separate Part II for
 * each spouse" (irs-2210-inst-2025::sec::part-ii-annualized-self-employment-tax::b01).
 */
function spouseSelfEmployment(info: ScheduleSEInfo): SelfEmploymentColumn | undefined {
  const second = filersOf(info)[1];
  if (!second) return undefined;
  const lines = second.lines;
  return {
    netEarnings: sum(lines["0.line.6"]),
    socialSecurityWages: wagesOf(lines["0.line.8d"], lines["0.line.8a"]),
  };
}

/* Undefined while a Form 1040 line it needs waits. */
export function yearColumnAmounts(
  form: ReturnAccessor,
  info: ScheduleSEInfo,
): YearColumnAmounts | undefined {
  const agi = numberOrBlank(form["form-1040.line.11a"]);
  const line18 = numberOrBlank(form["form-1040.line.18"]);
  const line22 = numberOrBlank(form["form-1040.line.22"]);
  if (agi === undefined || line18 === undefined || line22 === undefined) return undefined;
  return {
    adjustedGrossIncome: agi,
    itemizedDeductions: sum(form["schedule-a.0.line.17_total_itemized_deductions"]),
    qbiDeduction: sum(form["form-1040.line.13a"]),
    qualifiedDividends: sum(form["form-1040.line.3a"]),
    netCapitalGain: netLongTermGain(form),
    alternativeMinimumTax: sum(form["schedule-2.0.line.2_alternative_minimum_tax"]),
    nonrefundableCredits: atLeast(0, line18 - line22),
    selfEmploymentNetEarnings: sum(form["schedule-se.0.line.6"]),
    socialSecurityWages: wagesOf(form["schedule-se.0.line.8d"], form["schedule-se.0.line.8a"]),
    spouseSelfEmployment: spouseSelfEmployment(info),
  };
}

/* A Schedule SE line 6 that column (d) line 28 reads and the engine cannot compute. */
function selfEmploymentGap(form: ReturnAccessor, info: ScheduleSEInfo): string | undefined {
  const first = valueOrGap(form, "schedule-se.0.line.6");
  const second = filersOf(info)[1]?.lines["0.line.6"];
  const gap = [first, second].find(isUnsupported);
  return (
    gap &&
    `Schedule AI column (d) line 28 reads Schedule SE line 6, which is not computed (${gap.reason}).`
  );
}

/*
 * Why Schedule AI cannot be figured from the return, or undefined: the line 14
 * instructions allow other tax computations (Form 8615, a Schedule 1-A
 * deduction, a Form 4952 election), line 16 names no Schedule 2 line 1 tax,
 * and a Schedule SE line 6 is a gap.
 */
export function scheduleAIGap(form: ReturnAccessor, info: ScheduleSEInfo): string | undefined {
  const selfEmployment = selfEmploymentGap(form, info);
  if (selfEmployment) return selfEmployment;
  if (info.mustFile?.["form-8615"]?.value === true) {
    return "Schedule AI line 14 with Form 8615 (tax for a child's unearned income) is not figured by period.";
  }
  if (hasAmount(form, "form-1040.line.13b")) {
    return "Schedule AI line 14 lets the filer adjust for Schedule 1-A deductions (irs-2210-inst-2025::sec::line-14::b01) without saying how by period.";
  }
  if (hasAmount(form, "form-4952.0.line.4g_elected_investment_income")) {
    return "Schedule AI line 14 with a Form 4952 line 4g election is not figured by period.";
  }
  if (hasAmount(form, "schedule-2.0.line.1z_total_lines_1a_through_1y")) {
    return "Schedule 2 line 1z (an excess advance premium tax credit or a credit repayment) is in Part I line 1, but Schedule AI line 16 (irs-2210-inst-2025::sec::line-16::b01) does not name it.";
  }
  return undefined;
}
