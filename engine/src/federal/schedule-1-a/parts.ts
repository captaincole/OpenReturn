/* Schedule 1-A Parts II to IV: the deductions for tips, overtime and car loan interest. */

import type { BindingFn, FormAccessor } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Schedule1AFilingInfo } from "./filingInfo.js";
import {
  CAR_LOAN_ROWS,
  carLoanRow,
  carLoanRule,
  employeeTipLines,
  line5BusinessTips,
  overtimeRule,
  overtimeTotal,
  phaseOut,
  tipsRule,
  type CarLoanRow,
  type PhaseOutLines,
  type PhaseOutRule,
} from "./lines.js";
import type { FormSchedule1A } from "./types.js";

type Form = FormAccessor<FormSchedule1A>;
type Info = Schedule1AFilingInfo;
type Bindings = Partial<{ [K in keyof FormSchedule1A]: BindingFn<FormSchedule1A, Info, K> }>;

const MORE_THAN_TWO_VINS =
  "More than two vehicle loans: the VINs past the second go on an attached statement (irs-1040-inst-2025::sec::line-22-2::b01), and the engine writes no statements, so line 23 is not figured.";

const joint = (info: Info): boolean => info.filingStatus === "married_filing_jointly";

/*
 * Part II: "Fill out Part II only if you received qualified tips"
 * (irs-1040s1a-face-2025::sec::face-part-ii::b01; irs-1040-inst-2025::sec::part-ii::b02).
 * False when no one on the return may claim them (married filing separately,
 * no qualified tips); undefined while a row waits.
 */
function partIIApplies(info: Info): boolean | undefined {
  const { employeeTips, businessTips } = info.schedule1A ?? {};
  if (!employeeTips || !businessTips) return undefined;
  const employee = employeeTips.map((row) => sum(row.reported, row.form4137));
  return sum(...employee, ...businessTips.map((row) => row.tips)) > 0;
}

/* Part III: "Fill out Part III only if you received qualified overtime compensation" (face-part-iii::b01). */
function partIIIApplies(info: Info): boolean | undefined {
  const { w2Overtime, nonemployeeOvertime } = info.schedule1A ?? {};
  if (!w2Overtime || !nonemployeeOvertime) return undefined;
  return sum(...w2Overtime, ...nonemployeeOvertime) > 0;
}

/* Part IV: "Fill out Part IV only if you ... paid or accrued qualified passenger vehicle loan interest" (face-part-iv::b01). */
function carLoanRows(info: Info): CarLoanRow[] | undefined {
  const loans = info.schedule1A?.carLoans;
  if (!loans || !loans.some((loan) => loan.interestPaid > 0)) return undefined;
  return loans.map((loan) => carLoanRow(loan.vin, loan.interestPaid, loan.deductedElsewhere));
}

/*
 * A part that waits for an answer (resolveInfo.ts lists it in missingInputs).
 * Line 38 waits with it: adding 0 for it would understate the deduction.
 */
export function anyPartWaits(info: Info): boolean {
  return (
    partIIApplies(info) === undefined ||
    partIIIApplies(info) === undefined ||
    info.schedule1A?.carLoans === undefined
  );
}

interface Part {
  /* Line 6, 14c or 23: the total before the limit. */
  total: keyof FormSchedule1A;
  rule: (joint: boolean) => PhaseOutRule;
  applies: (info: Info) => boolean | undefined;
}

const PART_II: Part = {
  total: "0.line.6_total_qualified_tips",
  rule: tipsRule,
  applies: partIIApplies,
};
const PART_III: Part = {
  total: "0.line.14c_total_qualified_overtime",
  rule: overtimeRule,
  applies: partIIIApplies,
};
const PART_IV: Part = {
  total: "1.line.23_total_car_loan_interest",
  rule: carLoanRule,
  applies: (info) => carLoanRows(info) !== undefined,
};

/*
 * More than two loans: the gap of line 23, which lines 24–30 and line 38 carry,
 * so the return never drops the deduction without a sign.
 */
export function carLoanGap(info: Info): Unsupported | undefined {
  const rows = carLoanRows(info);
  return rows !== undefined && rows.length > CAR_LOAN_ROWS
    ? unsupported(MORE_THAN_TWO_VINS)
    : undefined;
}

/* The part's lines from its total and line 3 (lines.ts, phaseOut); undefined while either is blank. */
function phaseOutOf(form: Form, info: Info, part: Part): PhaseOutLines | Unsupported | undefined {
  if (part.applies(info) !== true) return undefined;
  if (part === PART_IV && carLoanGap(info)) return carLoanGap(info);
  const total = form[part.total];
  const magi = form["0.line.3_modified_agi"];
  if (typeof total !== "number" || typeof magi !== "number") return undefined;
  return phaseOut(total, magi, part.rule(joint(info)));
}

/* Lines 7–13, 15–21 or 24–30: one binding per line of the phase-out. */
function phaseOutBindings(
  part: Part,
  fields: Record<keyof PhaseOutLines, keyof FormSchedule1A>,
): Bindings {
  const out: Record<string, BindingFn<FormSchedule1A, Info, keyof FormSchedule1A>> = {};
  for (const [line, field] of Object.entries(fields) as Array<[keyof PhaseOutLines, string]>) {
    out[field] = (form, info) => {
      const lines = phaseOutOf(form, info, part);
      return isUnsupported(lines) ? lines : lines?.[line];
    };
  }
  return out as Bindings;
}

const tipLines = (info: Info) =>
  partIIApplies(info) ? employeeTipLines(info.schedule1A?.employeeTips ?? []) : undefined;

/* Part II, lines 4a–13. */
export function partIIBindings(): Bindings {
  return {
    "0.line.4a_tips_form_w2_box_7": (_, info) => tipLines(info)?.line4a,
    "0.line.4b_tips_form_4137": (_, info) => tipLines(info)?.line4b,
    "0.line.4c_employee_qualified_tips": (_, info) => tipLines(info)?.line4c,
    "0.line.5_business_qualified_tips": (_, info) =>
      partIIApplies(info) ? line5BusinessTips(info.schedule1A?.businessTips ?? []) : undefined,
    "0.line.6_total_qualified_tips": (form, info) =>
      partIIApplies(info)
        ? sumOrBlank(
            form["0.line.4c_employee_qualified_tips"],
            form["0.line.5_business_qualified_tips"],
          )
        : undefined,
    ...phaseOutBindings(PART_II, {
      capped: "0.line.7_tips_capped_25000",
      magi: "0.line.8_modified_agi_tips",
      threshold: "0.line.9_tips_magi_threshold",
      excess: "0.line.10_tips_magi_excess",
      steps: "0.line.11_tips_excess_thousands",
      reduction: "0.line.12_tips_phaseout_reduction",
      deduction: "0.line.13_qualified_tips_deduction",
    }),
  };
}

/* Part III, lines 14a–21. */
export function partIIIBindings(): Bindings {
  return {
    "0.line.14a_overtime_form_w2_box_1": (_, info) =>
      partIIIApplies(info) ? overtimeTotal(info.schedule1A?.w2Overtime ?? []) : undefined,
    "0.line.14b_overtime_form_1099": (_, info) =>
      partIIIApplies(info) ? overtimeTotal(info.schedule1A?.nonemployeeOvertime ?? []) : undefined,
    "0.line.14c_total_qualified_overtime": (form, info) =>
      partIIIApplies(info)
        ? sumOrBlank(
            form["0.line.14a_overtime_form_w2_box_1"],
            form["0.line.14b_overtime_form_1099"],
          )
        : undefined,
    ...phaseOutBindings(PART_III, {
      capped: "0.line.15_overtime_capped",
      magi: "0.line.16_modified_agi_overtime",
      threshold: "0.line.17_overtime_magi_threshold",
      excess: "0.line.18_overtime_magi_excess",
      steps: "0.line.19_overtime_excess_thousands",
      reduction: "0.line.20_overtime_phaseout_reduction",
      deduction: "0.line.21_qualified_overtime_deduction",
    }),
  };
}

const row = (info: Info, index: number): CarLoanRow | undefined => carLoanRows(info)?.[index];

/* Part IV, lines 22a–30. */
export function partIVBindings(): Bindings {
  return {
    "1.line.22a_vehicle_vin_col_i": (_, info) => row(info, 0)?.vin,
    "1.line.22a_interest_deducted_elsewhere_col_ii": (_, info) => row(info, 0)?.deductedElsewhere,
    "1.line.22a_interest_schedule_1a_col_iii": (_, info) => row(info, 0)?.schedule1A,
    "1.line.22b_vehicle_vin_col_i": (_, info) => row(info, 1)?.vin,
    "1.line.22b_interest_deducted_elsewhere_col_ii": (_, info) => row(info, 1)?.deductedElsewhere,
    "1.line.22b_interest_schedule_1a_col_iii": (_, info) => row(info, 1)?.schedule1A,
    // Line 23: "Add lines 22a and 22b, column (iii)" (face-part-iv::b01).
    "1.line.23_total_car_loan_interest": (_, info) => {
      const rows = carLoanRows(info);
      if (rows === undefined) return undefined;
      return carLoanGap(info) ?? sum(...rows.map((each) => each.schedule1A));
    },
    ...phaseOutBindings(PART_IV, {
      capped: "1.line.24_car_interest_capped",
      magi: "1.line.25_magi_from_line_3",
      threshold: "1.line.26_car_interest_threshold",
      excess: "1.line.27_magi_over_threshold",
      steps: "1.line.28_thousands_over_threshold",
      reduction: "1.line.29_car_interest_phaseout",
      deduction: "1.line.30_car_loan_interest_deduction",
    }),
  };
}
