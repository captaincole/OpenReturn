/*
 * Form 5074 Part II (irs-5074-form-2025::sec::face-part-ii::b01): the
 * adjustments to the income from Guam or the CNMI. Lines 17 to 20, 24 and 26
 * are stated parts of Schedule 1 lines; lines 21 to 23 and 25, and the Archer
 * MSA part of line 29, are the return's own deductions times a fraction. Each
 * function reads other forms' fields by their full id.
 */

import type { GuamCnmiTerritory } from "../../facts/index.js";
import { numberOrBlank, roundDollars, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import { unsupported } from "../../types.js";
import type { Form8853FilingInfo } from "../8853/filingInfo.js";
import { files8853 } from "../8853/results.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import { worksheetLine10 } from "../schedule-1/iraDeduction.js";
import { withLaterCopies } from "../schedule-se/copies.js";
import type { Form5074Column, Form5074FilingInfo } from "./filingInfo.js";
import {
  line29,
  listedTotal,
  territoryCompensation,
  territoryFraction,
  territoryShare,
} from "./lines.js";

/* Any form's accessor: full field ids ("form-1040.line.11a") resolve from every form. */
export type ReturnAccessor = { readonly [fieldId: string]: unknown };
export type Form5074Info = Form5074FilingInfo &
  Pick<Schedule1FilingInfo, "iraWages" | "iraContributions"> &
  Form8853FilingInfo;
export type Amount = number | Unsupported | undefined;
export type ColumnLine = (
  form: ReturnAccessor,
  info: Form5074Info,
  territory: GuamCnmiTerritory,
) => Amount;

export const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && (value as Unsupported).unsupported === true;

const NO_SCHEDULE_SE =
  "Lines 21 to 23 divide the territory's self-employment income by the total (worldwide) self-employment income (irs-5074-form-2025::sec::lines-21-through-23::b01), and the return has no Schedule SE line 3 to take the total from.";
const SELF_EMPLOYMENT_MORE_THAN_TOTAL =
  "The self-employment income stated for Guam and the CNMI is more than Schedule SE line 3, the total (worldwide) self-employment income; a territory's part cannot be more than the whole.";
const COMPENSATION_MORE_THAN_TOTAL =
  "The compensation from Guam and the CNMI (Part I lines 1 and 5 and the territory's part of the self-employment earnings) is more than the IRA Deduction Worksheet's line 10, the total compensation; a territory's part cannot be more than the whole.";
const IRA_GAP =
  "Line 25 takes the territory's part of the IRA deduction (irs-5074-form-2025::sec::line-25::b01), and Schedule 1 line 20 has no amount the engine figures (a case of its worksheet, or an answer it waits for).";
const IRA_JOINT_GAP =
  "Line 25 shares each spouse's IRA deduction by that spouse's own compensation from the territory and in total (irs-5074-form-2025::sec::line-25::b01), and the engine does not split the territory compensation between spouses.";
const ARCHER_MSA_GAP =
  "Line 29 takes the territory's part of the Archer MSA deduction (irs-5074-form-2025::sec::line-29::b01), and Schedule 1 line 23 has no amount the engine figures.";
const ARCHER_MSA_JOINT_GAP =
  "Line 29 allocates an Archer MSA deduction on a joint return per spouse like an IRA deduction (irs-5074-form-2025::sec::line-29::b01, ::line-25::b01), and the engine does not split territory compensation between spouses.";

const other = (territory: GuamCnmiTerritory): GuamCnmiTerritory =>
  territory === "guam" ? "cnmi" : "guam";

const columnOf = (info: Form5074Info, territory: GuamCnmiTerritory) => info.form5074?.[territory];

/*
 * A stated part of one of the return's lines. Both columns together cannot be
 * more than the line: a territory's part of an amount is never more than the
 * amount. A blank line counts as 0.
 *
 * Each column rounds its own part, and the return's line keeps the cents
 * while adding and rounds only the total (irs-1040-inst-2025::sec::rounding-off-to-whole::b01).
 * So two parts with 50 cents or more can add to $1 more than the line on a
 * return that is right: $640.50 + $210.50 is 641 + 211 = 852 against a line
 * of 851. One rounded part is never more than its rounded whole.
 */
export const ROUNDING_ALLOWANCE = 1;

export function partOfReturnLine(
  pick: (column: Form5074Column) => number | undefined,
  returnLine: string,
): ColumnLine {
  return (form, info, territory) => {
    const column = columnOf(info, territory);
    const own = column && pick(column);
    if (own === undefined) return undefined;
    const secondColumn = columnOf(info, other(territory));
    const second = secondColumn && pick(secondColumn);
    const both = sum(own, second);
    const allowance = second === undefined ? 0 : ROUNDING_ALLOWANCE;
    if (both <= sum(form[returnLine]) + allowance) return own;
    return unsupported(
      `This line of both columns adds to ${both}, more than ${returnLine} of the return; a territory's part of an amount cannot be more than the amount.`,
    );
  };
}

/* The self-employment fraction of lines 21 to 23; undefined while the income is missing. */
function selfEmploymentFraction(
  form: ReturnAccessor,
  info: Form5074Info,
  territory: GuamCnmiTerritory,
): Amount {
  const column = columnOf(info, territory);
  if (column === undefined || column.waitsForSelfEmploymentIncome) return undefined;
  const part = column.amounts.selfEmploymentIncome ?? 0;
  if (part <= 0) return 0;
  // The return's Schedule SE line 3: each spouse's on a joint return.
  const whole = numberOrBlank(withLaterCopies(form["schedule-se.0.line.3"], info, "0.line.3"));
  if (whole === undefined) return unsupported(NO_SCHEDULE_SE);
  const secondPart = columnOf(info, other(territory))?.amounts.selfEmploymentIncome ?? 0;
  if (roundDollars(part + Math.max(0, secondPart)) > whole) {
    return unsupported(SELF_EMPLOYMENT_MORE_THAN_TOTAL);
  }
  return territoryFraction(part, whole);
}

/*
 * Lines 21 to 23 (irs-5074-form-2025::sec::lines-21-through-23::b01): the
 * deduction on the Schedule 1 line times the self-employment fraction. Blank
 * with no deduction, or with no self-employment income from the territory.
 */
export function selfEmploymentShare(returnLine: string): ColumnLine {
  return (form, info, territory) => {
    if (columnOf(info, territory) === undefined) return undefined;
    const deduction = numberOrBlank(form[returnLine]);
    if (deduction === undefined || deduction <= 0) return undefined;
    const fraction = selfEmploymentFraction(form, info, territory);
    if (typeof fraction !== "number") return fraction;
    return fraction > 0 ? territoryShare(deduction, fraction) : undefined;
  };
}

/* The worldwide net earnings from self-employment, as Schedule 1 line 20's worksheet line 9 takes them. */
const selfEmploymentEarnings = (form: ReturnAccessor, info: Form5074Info): number =>
  sum(withLaterCopies(form["schedule-se.0.line.6"], info, "0.line.6")) -
  sum(form["schedule-1.1.line.15"], form["schedule-1.1.line.16"]);

function compensationFrom(
  form: ReturnAccessor,
  info: Form5074Info,
  territory: GuamCnmiTerritory,
): Amount {
  const column = columnOf(info, territory);
  if (column === undefined) return 0;
  const earnings = selfEmploymentEarnings(form, info);
  const fraction = earnings > 0 ? selfEmploymentFraction(form, info, territory) : 0;
  if (typeof fraction !== "number") return fraction;
  return territoryCompensation(column.partI, earnings, fraction);
}

/*
 * Line 25's fraction: "(1) dividing your Guam or CNMI compensation or earned
 * income by your total (worldwide) compensation or earned income"
 * (irs-5074-form-2025::sec::line-25::b01). The total is the IRA Deduction
 * Worksheet's line 10, the compensation Schedule 1 line 20 is limited by.
 */
function compensationFraction(
  form: ReturnAccessor,
  info: Form5074Info,
  territory: GuamCnmiTerritory,
): Amount {
  const own = compensationFrom(form, info, territory);
  if (typeof own !== "number") return own;
  const second = compensationFrom(form, info, other(territory));
  const earnings = selfEmploymentEarnings(form, info);
  const whole = worksheetLine10(sum(info.iraWages, form["schedule-1.0.line.2a"]), earnings);
  if (roundDollars(own + (typeof second === "number" ? second : 0)) > roundDollars(whole)) {
    return unsupported(COMPENSATION_MORE_THAN_TOTAL);
  }
  return territoryFraction(own, whole);
}

/* A deduction of the return times the compensation fraction; blank with no deduction. */
function compensationShare(
  deduction: number,
  form: ReturnAccessor,
  info: Form5074Info,
  territory: GuamCnmiTerritory,
): Amount {
  if (deduction <= 0) return undefined;
  const fraction = compensationFraction(form, info, territory);
  if (typeof fraction !== "number") return fraction;
  return fraction > 0 ? territoryShare(deduction, fraction) : undefined;
}

/*
 * Line 25: "Enter the total of your and your spouse's IRA deductions
 * attributable to Guam or CNMI compensation or earned income"
 * (irs-5074-form-2025::sec::line-25::b01): Schedule 1 line 20 times the
 * compensation fraction. "Figure the amount of your spouse's IRA deduction the
 * same way": on a joint return the territory compensation has no owner, a gap.
 */
export const iraShare: ColumnLine = (form, info, territory) => {
  if (columnOf(info, territory) === undefined) return undefined;
  const deduction = numberOrBlank(form["schedule-1.1.line.20"]);
  if (deduction === undefined) {
    return (info.iraContributions ?? 0) > 0 ? unsupported(IRA_GAP) : undefined;
  }
  if (deduction > 0 && info.filingStatus === "married_filing_jointly") {
    return unsupported(IRA_JOINT_GAP);
  }
  return compensationShare(deduction, form, info, territory);
};

/*
 * "If you or your spouse had an Archer MSA deduction on Schedule 1 (Form
 * 1040), figure the amount to report on line 29 in the same way as you would
 * an IRA deduction" (irs-5074-form-2025::sec::line-29::b01). Schedule 1 line
 * 23 has an amount only when Form 8853 files.
 */
export const archerMsaShare: ColumnLine = (form, info, territory) => {
  if (columnOf(info, territory) === undefined) return undefined;
  if (!files8853(info)) return undefined;
  const deduction = numberOrBlank(form["schedule-1.1.line.23"]);
  if (deduction === undefined) return unsupported(ARCHER_MSA_GAP);
  if (deduction <= 0) return undefined;
  if (info.filingStatus === "married_filing_jointly") {
    return unsupported(ARCHER_MSA_JOINT_GAP);
  }
  return compensationShare(deduction, form, info, territory);
};

/* Line 29's other deductions: the stated part of Schedule 1 line 25, "Total other adjustments". */
const otherAdjustments = partOfReturnLine(
  (column) => listedTotal(column.amounts.otherAdjustments),
  "schedule-1.1.line.25",
);

/* Lines 17 to 26 in form order, each with its fieldId stem. Lines 27 and 28 are reserved. */
type StatedAdjustment =
  | "educatorExpenses"
  | "reservistAndArtistExpenses"
  | "hsaDeduction"
  | "armedForcesMovingExpenses"
  | "earlyWithdrawalPenalty"
  | "studentLoanInterest";

/* A stated adjustment, rounded to whole dollars, up to its Schedule 1 line. */
const statedAdjustment = (key: StatedAdjustment, returnLine: string): ColumnLine =>
  partOfReturnLine((column) => roundDollars(column.amounts[key]), returnLine);

export const PART_II_LINES: ReadonlyArray<[string, ColumnLine]> = [
  ["17_educator_expenses", statedAdjustment("educatorExpenses", "schedule-1.1.line.11")],
  [
    "18_reservist_business_expenses",
    statedAdjustment("reservistAndArtistExpenses", "schedule-1.1.line.12"),
  ],
  ["19_hsa_deduction", statedAdjustment("hsaDeduction", "schedule-1.1.line.13")],
  ["20_moving_expenses", statedAdjustment("armedForcesMovingExpenses", "schedule-1.1.line.14")],
  ["21_se_tax_deduction", selfEmploymentShare("schedule-1.1.line.15")],
  ["22_se_retirement_plans", selfEmploymentShare("schedule-1.1.line.16")],
  ["23_se_health_insurance", selfEmploymentShare("schedule-1.1.line.17")],
  [
    "24_early_withdrawal_penalty",
    statedAdjustment("earlyWithdrawalPenalty", "schedule-1.1.line.18"),
  ],
  ["25_ira_deduction", iraShare],
  ["26_student_loan_interest", statedAdjustment("studentLoanInterest", "schedule-1.1.line.21")],
];

/*
 * Line 29: "Add lines 17 through 28", with the Archer MSA part and the other
 * deductions attributable to the territory's income (line-29::b01). It waits
 * while lines 21 to 23 wait for the self-employment income.
 */
export const line29Amount: ColumnLine = (form, info, territory) => {
  const column = columnOf(info, territory);
  if (column === undefined || column.waitsForSelfEmploymentIncome) return undefined;
  const parts = [
    ...PART_II_LINES.map(([, line]) => line(form, info, territory)),
    archerMsaShare(form, info, territory),
    otherAdjustments(form, info, territory),
  ];
  const gap = parts.find(isGap);
  if (gap !== undefined) return gap;
  return line29(parts as Array<number | undefined>);
};
