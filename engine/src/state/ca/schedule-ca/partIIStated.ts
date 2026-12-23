/*
 * Schedule CA (540) Part II lines that the engine figures from the federal
 * forms (line 4 column C) or that hold the California differences the
 * taxpayer states (statedAdjustments.ts), and the totals of their columns.
 * Each prints only while Part II is in use, with a completed federal Schedule
 * A (line 17 holds an amount), as lines 21 and 23 do (bindings.ts).
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import { sumOverCopies } from "../../../federal/8889/results.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { statedAddition, statedSubtraction } from "./statedAdjustments.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];
type Form = FormAccessor<ScheduleCa>;

/* Schedule A line 3: "Multiply line 2 by 7.5% (0.075)" (irs-1040sa-inst-2025, the form). */
export const MEDICAL_FLOOR_RATE = 0.075;
const HSA_PAID_LINE = "0.line.15_qualified_medical_expenses";

const partIIInUse = (form: Form) =>
  numberOrBlank(form["schedule-a.0.line.17_total_itemized_deductions"]) !== undefined;

/* A stated amount, only while Part II is in use. */
const whilePartII = (form: Form, amount: number | undefined) =>
  partIIInUse(form) ? amount : undefined;

/* A column B amount that takes out part of column A: never more than column A. */
function partOfColumnA(form: Form, columnA: unknown, stated: number | undefined) {
  const federal = numberOrBlank(columnA);
  if (!partIIInUse(form) || stated === undefined || federal === undefined) return undefined;
  return Math.min(stated, federal);
}

/*
 * The California medical deduction less the federal one, as a pure sum of
 * amounts: the expenses on line 1, the self-employed health insurance a
 * California employee moves here, the HSA-paid expenses, less the 7.5% floor.
 */
export function medicalColumnC(input: {
  federalExpenses: number;
  employeeHealthInsurance: number;
  hsaPaidExpenses: number;
  floor: number;
  federalDeduction: number;
}): number | undefined {
  const moved = input.employeeHealthInsurance + input.hsaPaidExpenses;
  const california = atLeast(0, input.federalExpenses + moved - input.floor);
  const difference = california - input.federalDeduction;
  return difference > 0 ? difference : undefined;
}

/*
 * DECISION (2026-12-01, by the author, schedule-ca-1): line 4 column C adds
 * both California-only expenses to line 1 and takes the 7.5% floor once.
 * - Self-employed health insurance of a California employee: "Combine the
 *   amount paid for self-employed health insurance with other medical and
 *   dental expenses (as applicable). The total amount of the medical and
 *   dental expenses is subject to the 7.5% of federal AGI threshold. Enter the
 *   difference between the medical and dental expense deduction allowed for
 *   California and federal on line 4, column C"
 *   (ca-540-sched-ca-inst-2025::sec::line-1-through-line-4::b01).
 * - HSA: "If you received a tax-free HSA distribution for qualified medical
 *   expenses, enter the qualified expenses paid that exceed 7.5% of federal
 *   AGI on line 4, column C" (same block), which read alone floors the HSA
 *   expenses by themselves.
 * The form's arithmetic has one floor (line 4 is line 1 less line 3), so the
 * HSA-paid expenses (Form 8889 line 15) join line 1 like the insurance. With
 * $2,000 on line 1, $3,000 paid from an HSA and a $4,000 floor, column C is
 * $1,000; the second text alone would give $0.
 */
function line4ColumnC(form: Form, info: ScheduleCaFilingInfo) {
  const federalAgi = numberOrBlank(form["form-1040.line.11b"]);
  const floor =
    numberOrBlank(form["4.page2.medical_agi_threshold"]) ??
    (federalAgi === undefined
      ? undefined
      : atLeast(0, roundDollars(federalAgi * MEDICAL_FLOOR_RATE)));
  return line4ColumnCWithFloor(form, info, floor);
}

/*
 * Line 4 column C with a given 7.5% floor: the floor of federal AGI, or of
 * federal AGI less a tribal member's exempt military pay (tribalExemption.ts).
 */
export function line4ColumnCWithFloor(
  form: Form,
  info: ScheduleCaFilingInfo,
  floor: number | undefined,
) {
  if (!partIIInUse(form) || floor === undefined) return undefined;
  return medicalColumnC({
    federalExpenses: sum(form["4.page2.medical_dental_expenses"]),
    // Line 17 column B: the deduction California does not allow an employee (answerLines.ts).
    employeeHealthInsurance: sum(form["2.line.c17_subtractions"]),
    // Form 8889 line 15 of each spouse's form (federal/8889/results.ts), not the first copy's alone.
    hsaPaidExpenses: sum(numberOrBlank(sumOverCopies(info, HSA_PAID_LINE))),
    floor,
    federalDeduction: sum(form["4.page2.medical_line4_federal"]),
  });
}

/* Line 14 column C: "Add lines 11 through 13" (the form). */
const CHARITY_ADDITIONS = [
  "5.page2.charity_11_additions",
  "5.page2.charity_12_additions",
  "5.page2.charity_13_additions",
] as const;

/* Line 27: the stated signed amount; 0 prints nothing. */
function line27Amount(form: Form, info: ScheduleCaFilingInfo) {
  const amount = info.caLine27Amount;
  if (amount === undefined || amount === 0) return undefined;
  return whilePartII(form, roundDollars(amount));
}

export const partIIStatedBindings: Bindings = {
  "4.page2.medical_line4_additions": line4ColumnC,
  /*
   * Line 6: "California does not allow a deduction for foreign income taxes.
   * Enter that amount on line 6, column B ... Generation skipping transfer
   * tax ... on line 6, column B"; "Federal law suspended the deduction for
   * foreign property taxes. California law does not conform. Enter the amount
   * on line 6, column C" (ca-540-sched-ca-inst-2025::sec::line-6-other-taxes::b01).
   * Schedule A line 6 is one stated total, so the taxpayer states its parts.
   */
  "4.page2.taxes_6_subtractions": (form, info) =>
    partOfColumnA(form, form["4.page2.taxes_6_federal"], statedSubtraction(info, "p2_6")),
  "4.page2.taxes_6_additions": (form, info) => whilePartII(form, statedAddition(info, "p2_6")),
  /*
   * Line 8: "If your deduction was limited under federal law, enter an
   * adjustment on line 8, column C for the amount over the federal limit"
   * (::line-8-home-mortgage-interest::b01). The engine applies no limit to the
   * interest and points not on a Form 1098, so the taxpayer states it.
   */
  "4.page2.interest_8b_additions": (form, info) => whilePartII(form, statedAddition(info, "p2_8b")),
  "4.page2.interest_8c_additions": (form, info) => whilePartII(form, statedAddition(info, "p2_8c")),
  /*
   * Line 8e column B totals lines 8a to 8c column B, which the form does not
   * print: the line 8 instructions enter every adjustment "on line 8, column
   * C" (::line-8-home-mortgage-interest::b01). Blank by rule.
   */
  "4.page2.interest_8e_subtractions": () => undefined,
  /*
   * Lines 11 and 12 column C: the instructions name only column B entries
   * (::line-11-gifts-by-cash-or-check::b01, ::b02;
   * ::line-12-other-than-by-cash-or-check::b01, ::b02). Blank by rule; a
   * larger California carryover goes on line 13, column C (::line-13-carryover-from-prior-year::b01).
   */
  "5.page2.charity_11_additions": () => undefined,
  "5.page2.charity_12_additions": () => undefined,
  "5.page2.charity_13_subtractions": (form, info) =>
    partOfColumnA(form, form["5.page2.charity_13_federal"], statedSubtraction(info, "p2_13")),
  "5.page2.charity_13_additions": (form, info) => whilePartII(form, statedAddition(info, "p2_13")),
  "5.page2.charity_14_additions": (form) => sumOrBlank(...CHARITY_ADDITIONS.map((id) => form[id])),
  /*
   * Line 15: "complete another federal Form 4684, Casualties and Thefts,
   * using California amounts. Enter the difference between the federal and
   * California amount in column B or column C"
   * (::line-15-casualty-or-theft-loss-es::b01). The taxpayer states it.
   */
  "5.page2.casualty_15_subtractions": (form, info) =>
    partOfColumnA(form, form["5.page2.casualty_15_federal"], statedSubtraction(info, "p2_15")),
  "5.page2.casualty_15_additions": (form, info) => whilePartII(form, statedAddition(info, "p2_15")),
  // Line 16 (::line-16-other-itemized-deductions::b01 to b03): lottery losses, estate tax, repayments.
  "5.page2.other_deductions_16_subtractions": (form, info) =>
    partOfColumnA(
      form,
      form["5.page2.other_deductions_16_federal"],
      statedSubtraction(info, "p2_16"),
    ),
  "5.page2.other_deductions_16_additions": (form, info) =>
    whilePartII(form, statedAddition(info, "p2_16")),
  // Line 19: Form 2106 line 10 with California amounts (::line-19-unreimbursed-employee-expenses::b01).
  "5.page2.job_expenses_19": (form, info) =>
    whilePartII(form, positiveRounded(info.caUnreimbursedEmployeeExpenses)),
  // Line 20: the tax preparation fees paid (::line-20-tax-preparation-fees::b01).
  "5.page2.job_expenses_20": (form, info) =>
    whilePartII(form, positiveRounded(info.caTaxPreparationFees)),
  /*
   * Line 27: the adoption cost credit, expenses of income California does not
   * tax and a state legislator's travel "as a negative number"; expenses of
   * income only California taxes and utility-loan interest "as a positive
   * number" (::line-27-other-adjustments::b01, ::b02). One stated total.
   */
  "5.page2.other_adjustments_27_amount": line27Amount,
  "5.page2.other_adjustments_27_type": (form, info) =>
    line27Amount(form, info) === undefined ? undefined : info.caLine27Description,
};

function positiveRounded(amount: number | undefined) {
  return amount !== undefined && amount > 0 ? roundDollars(amount) : undefined;
}
