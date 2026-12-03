/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { lookupStandardDeduction } from "../../../data/standardDeduction.js";
import { defineForm, type FormAccessor, type FormSpec } from "../../../defineForm.js";
import { sumOverCopies } from "../../../federal/8889/results.js";
import { atLeast, numberOrBlank, roundDollars, sum, sumOrBlank } from "../../../money.js";
import { assumedNone, unsupported } from "../../../types.js";
import { alimonyBindings } from "./alimony.js";
import { answerLines } from "./answerLines.js";
import { canceledDebtBindings } from "./canceledDebt.js";
import {
  LINE_7A_ADDITIONS_GAP,
  LINE_7A_SUBTRACTIONS_GAP,
  scheduleDCaAdjustment,
} from "./capitalGain.js";
import { childIncomeBindings } from "./childIncome.js";
import { collegeAccessGiftBindings } from "./collegeAccessGift.js";
import { line12Adjustment, line12Federal } from "./employeeBusinessExpenses.js";
import { excessBusinessLossBindings } from "./excessBusinessLoss.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { foreignExclusionBindings } from "./foreignExclusion.js";
import { form8853Bindings } from "./form8853.js";
import { partIIUnsupported } from "./increasedStandard.js";
import {
  CA_MISC_FLOOR_RATE,
  caItemizedLine29,
  gamblingLossesOnScheduleALine16,
} from "./itemizedWorksheet.js";
import { LINE_10_SUBTRACTIONS_BEFORE_NOL } from "./line10.js";
import { line5bSubtractions } from "./lumpSum.js";
import { mortgageCreditBindings } from "./mortgageCredit.js";
import { movingExpenseBindings } from "./movingExpenses.js";
import { naturalHeritageBindings } from "./naturalHeritage.js";
import { nolDeductionBindings } from "./nolDeduction.js";
import { otherGainsBindings } from "./otherGains.js";
import { partIIStatedBindings } from "./partIIStated.js";
import { partIStatedBindings } from "./partIStated.js";
import { partIWaits } from "./partIWaits.js";
import { withRdpColumnA } from "./rdpColumnA.js";
import { sectionCBindings } from "./sectionC.js";
import { sectionInclusionBindings } from "./sectionInclusion.js";
import { treatyExemptionBindings } from "./treatyExemption.js";
import { withTribalExemption } from "./tribalExemption.js";
import { trustDistributionBindings } from "./trustDistribution.js";
import type { ScheduleCa } from "./types.js";

const LINE_1F_WITHOUT_8839 =
  "Employer-provided adoption benefits from Form 8839 (federal 1040 line 1f) — no scenario modeled yet.";

const text = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];

/*
 * MANUAL EDIT: with the federal increased standard deduction, Schedule A
 * prints only line 16, the loss plus the federal standard deduction
 * (irs-1040sa-inst-2025::sec::other-itemized-deductions::b01). Part II needs
 * federal Schedule A completed as if itemizing
 * (ca-540-sched-ca-inst-2025::sec::part-ii-adjustments-to-federal-itemized-deductions::b01),
 * which the engine does not print, so lines 1–30 are unsupported: a person
 * completes them. Line 30 too: California allows the disaster loss only to an
 * itemizer
 * (ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b01),
 * so its standard deduction may understate the deduction. Undefined (Form 4684
 * waits) waits too, or carries Form 4684's gap.
 */
function waitsWithIncreasedStandard(bindings: Bindings): Bindings {
  const partII = (key: string) => key.startsWith("4.page2.") || key.startsWith("5.page2.");
  return Object.fromEntries(
    Object.entries(bindings).map(([key, bind]) => [
      key,
      !partII(key) || !bind
        ? bind
        : (form: FormAccessor<ScheduleCa>, info: ScheduleCaFilingInfo) =>
            info.increasedStandardDeduction === false ? bind(form, info) : partIIUnsupported(info),
    ]),
  ) as Bindings;
}

/* A copied federal amount prints only when it is not 0 (a fully qualified HSA leaves Form 8889 line 16 at 0). */
function amountIfNonzero(value: unknown): number | undefined {
  const amount = numberOrBlank(value);
  return amount === 0 ? undefined : amount;
}

/* Line 27, column B or C: line 10 less line 26; blank when both are blank. */
function line27Total(line10: unknown, line26: unknown): number | undefined {
  const income = numberOrBlank(line10);
  const adjustments = numberOrBlank(line26);
  if (income === undefined && adjustments === undefined) return undefined;
  return sum(income) - sum(adjustments);
}

/* Line 9a col B: lines 8a through 8z, column B. */
const OTHER_INCOME_SUBTRACTIONS = [
  "1.line.b8b_subtractions",
  "1.line.b8c_subtractions",
  "1.line.b8f_subtractions",
  "1.line.b8n_subtractions",
  "1.line.b8o_subtractions",
  "1.line.b8p_subtractions",
  "1.line.b8v_subtractions",
  "1.line.b8z_subtractions",
] as const;

/* Line 26: "Add line 11 through line 23 and line 25", column A and column B. */
const ADJUSTMENTS_FEDERAL = [
  "2.line.c11_federal",
  "2.line.c12_federal",
  "2.line.c13_federal",
  "2.line.c14_federal",
  "2.line.c15_federal",
  "2.line.c16_federal",
  "2.line.c17_federal",
  "2.line.c18_federal",
  "2.line.c19a_federal",
  "2.line.c20_federal",
  "2.line.c21_federal",
  "2.line.c23_federal",
  "3.line.c25_federal",
] as const;
const ADJUSTMENT_SUBTRACTIONS = [
  "2.line.c11_subtractions",
  "2.line.c12_subtractions",
  "2.line.c13_subtractions",
  "2.line.c15_subtractions",
  "2.line.c17_subtractions",
  "2.line.c20_subtractions",
  "3.line.c25_subtractions",
] as const;

/*
 * Line 26 col A adds the Section C lines, each a copy of its Schedule 1 line
 * (lines 11 through 21, 23 and 25; line 19a for line 19). The total holds only
 * when it equals Schedule 1 line 26; otherwise Schedule 1 holds an adjustment
 * that no Section C line copies.
 */
function adjustmentsTotalFederal(form: FormAccessor<ScheduleCa>) {
  const total = sumOrBlank(...ADJUSTMENTS_FEDERAL.map((id) => form[id]));
  const federal = numberOrBlank(form["schedule-1.1.line.26"]);
  if (sum(total) === sum(federal)) return total;
  return unsupported(
    "Schedule 1 line 26 holds an adjustment that no Section C line copies (Section C copies Schedule 1 lines 11 through 21, 23 and 25).",
  );
}

/*
 * The rules of every field, exported so that Schedule CA (540NR) runs the
 * same column A to C rules on its own lines (schedule-ca-540nr/fromScheduleCa.ts).
 */
const BINDINGS_BEFORE_FTB_3504: Bindings = waitsWithIncreasedStandard({
  ...sectionCBindings,
  // Part I column A copies and the columns B and C the taxpayer states (partIStated.ts).
  ...partIStatedBindings,
  // Lines 2a and 19a column C: alimony California still counts (alimony.ts).
  ...alimonyBindings,
  // Part II line 4 column C and the stated Part II amounts (partIIStated.ts).
  ...partIIStatedBindings,
  // MANUAL EDIT: lines 8d and 24j from federal Form 2555 (foreignExclusion.ts).
  ...foreignExclusionBindings,
  // MANUAL EDIT: lines 8n and 8o from federal Schedule 1, taken out in column B (sectionInclusion.ts).
  ...sectionInclusionBindings,
  // MANUAL EDIT: line 4 from Form 4797 and Schedule D-1 (otherGains.ts).
  ...otherGainsBindings,
  ...childIncomeBindings,
  ...excessBusinessLossBindings,
  // MANUAL EDIT: line 8z column C from FTB 5870A or an untaxed trust distribution (trustDistribution.ts).
  ...trustDistributionBindings,
  // MANUAL EDIT: line 8z column C adds back a federal treaty exemption (treatyExemption.ts).
  ...treatyExemptionBindings,
  ...nolDeductionBindings,
  ...movingExpenseBindings,
  ...mortgageCreditBindings,
  ...form8853Bindings,
  // MANUAL EDIT: line 8c columns A and C from Schedule 1 and Form 982 (canceledDebt.ts).
  ...canceledDebtBindings,
  // MANUAL EDIT: line 12 column B takes out the FTB 3503 property's deduction (naturalHeritage.ts).
  ...naturalHeritageBindings,
  // MANUAL EDIT: line 11 column B for a College Access contribution, and line 14's total (collegeAccessGift.ts).
  ...collegeAccessGiftBindings,
  "0.line.2b_federal": (form) => {
    const value = form["form-1040.line.2b"];
    return typeof value === "number" ? value : undefined;
  },
  "1.line.b8z_federal": (form) => {
    const value = form["schedule-1.0.line.8z"];
    return typeof value === "number" ? value : undefined;
  },
  /*
   * MANUAL EDIT: col A copies federal Schedule 1 line 7. "California excludes
   * unemployment compensation from taxable income. Enter on line 7, column B
   * the amount of unemployment compensation shown in column A"
   * (ca-540-sched-ca-inst-2025::sec::line-7-unemployment-compensation::b01).
   */
  "0.line.b7_federal": (form) => numberOrBlank(form["schedule-1.0.line.7"]),
  "0.line.b7_subtractions": (form) => numberOrBlank(form["0.line.b7_federal"]),
  // MANUAL EDIT: col A copies federal Schedule 1 line 5; blank when it is blank.
  "0.line.b5_federal": (form) => numberOrBlank(form["schedule-1.0.line.5"]),
  "2.line.b9a_federal": (form) => {
    const value = form["schedule-1.0.line.9"];
    return typeof value === "number" ? value : undefined;
  },
  /*
   * MANUAL EDIT: column A copies Schedule 1 line 8p, the federal excess
   * business loss adjustment that line 9a column A already holds
   * (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b04). Columns B
   * and C take FTB 3461 (excessBusinessLoss.ts).
   */
  "1.line.b8p_federal": (form) => amountIfNonzero(form["schedule-1.0.line.8p"]),
  // MANUAL EDIT: col A copies Schedule 1 line 8f (income from Form 8889).
  "1.line.b8f_federal": (form) => amountIfNonzero(form["schedule-1.0.line.8f"]),
  /*
   * MANUAL EDIT: HSA distributions not used for qualified medical expenses and
   * included in federal income are not taxable for California
   * (ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03): Form 8889 line 16
   * of each spouse's form (federal/8889/results.ts).
   */
  "1.line.b8f_subtractions": (_, info) =>
    amountIfNonzero(sumOverCopies(info, "0.line.16_taxable_hsa_distributions")),
  "2.line.b9a_subtractions": (form) =>
    sumOrBlank(...OTHER_INCOME_SUBTRACTIONS.map((id) => form[id])),
  /*
   * MANUAL EDIT: California does not conform to the HSA deduction: "Enter the
   * amount from line 13, column A, on line 13, column B"
   * (ca-540-sched-ca-inst-2025::sec::line-11-through-line-25::b01).
   */
  "2.line.c13_federal": (form) => amountIfNonzero(form["schedule-1.1.line.13"]),
  "2.line.c13_subtractions": (form) => numberOrBlank(form["2.line.c13_federal"]),
  /*
   * MANUAL EDIT: column A copies the federal amount, Schedule 1 line 14 (Form 3903
   * line 5). Column C takes FTB 3913 (movingExpenses.ts)
   * (ca-540-sched-ca-inst-2025::sec::line-11-through-line-25::b01).
   */
  "2.line.c14_federal": (form) => amountIfNonzero(form["schedule-1.1.line.14"]),
  // MANUAL EDIT: line 12 from Schedule 1 line 12 (Form 2106); columns B and C (employeeBusinessExpenses.ts).
  "2.line.c12_federal": line12Federal,
  "2.line.c12_subtractions": line12Adjustment,
  "2.line.c12_additions": line12Adjustment,
  "3.line.c26_federal": (form) => adjustmentsTotalFederal(form),
  "3.line.c26_subtractions": (form) => sumOrBlank(...ADJUSTMENT_SUBTRACTIONS.map((id) => form[id])),
  /*
   * MANUAL EDIT: a contractor's gross income when an employee for California:
   * "enter the amount reported as gross income of the business ... as wages on
   * line 1a, column C" (ca-540-sched-ca-inst-2025::sec::a-total-amount-from-federal-form-s-w-2-box-1::b01).
   * The employer HSA contribution goes on line 1h, column C (movingExpenses.ts).
   */
  "0.line.1a_additions": (_, info) => {
    const grossIncome = info.caEmployeeAmounts?.grossIncome;
    return grossIncome ? roundDollars(grossIncome) : undefined;
  },
  // MANUAL EDIT: Sections B and C from the Schedule 1 answers and activities (answerLines.ts).
  ...answerLines(),
  "0.line.1z_additions": (form) =>
    sumOrBlank(
      form["0.line.1a_additions"],
      form["0.line.1b_additions"],
      form["0.line.1c_additions"],
      form["0.line.1d_additions"],
      form["0.line.1e_additions"],
      form["0.line.1f_additions"],
      form["0.line.1g_additions"],
      form["0.line.1h_additions"],
      form["0.line.1i_additions"],
    ),
  // Blank while a Part I line waits for an answer (partIWaits.ts).
  "2.line.b10_additions": (form, info) =>
    partIWaits(info)
      ? undefined
      : sumOrBlank(
          form["0.line.1z_additions"],
          form["0.line.2b_additions"],
          form["0.line.3b_additions"],
          form["0.line.4b_additions"],
          form["0.line.5b_additions"],
          form["0.line.7a_additions"],
          form["0.line.b2a_additions"],
          form["0.line.b3_additions"],
          form["0.line.b4_additions"],
          form["0.line.b5_additions"],
          form["0.line.b6_additions"],
          form["2.line.b9a_additions"],
        ),
  /*
   * MANUAL EDIT: col A copies 1040 lines 4a–6b, blank when the federal line
   * is blank. CA excludes Social Security: col B takes line 6b.
   */
  "0.line.4a_federal": (form) => numberOrBlank(form["form-1040.line.4a"]),
  "0.line.4b_federal": (form) => numberOrBlank(form["form-1040.line.4b"]),
  "0.line.5a_federal": (form) => numberOrBlank(form["form-1040.line.5a"]),
  "0.line.5b_federal": (form) => numberOrBlank(form["form-1040.line.5b"]),
  "0.line.6a_federal": (form) => numberOrBlank(form["form-1040.line.6a"]),
  "0.line.6b_federal": (form) => numberOrBlank(form["form-1040.line.6b"]),
  "0.line.6b_subtractions": (form) => numberOrBlank(form["0.line.6b_federal"]),
  // MANUAL EDIT: the part of line 5b that Schedule G-1 taxes (lumpSum.ts).
  "0.line.5b_subtractions": line5bSubtractions,
  // MANUAL EDIT: the lines before FTB 3805V's (line10.ts), then lines 9b1 to 9b3.
  "2.line.b10_subtractions": (form, info) =>
    partIWaits(info)
      ? undefined
      : sumOrBlank(
          ...LINE_10_SUBTRACTIONS_BEFORE_NOL.map((id) => form[id]),
          form["2.line.b9b1_subtractions"],
          form["2.line.b9b2_subtractions"],
          form["2.line.b9b3_subtractions"],
        ),
  /*
   * MANUAL EDIT: "Subtract line 26 from line 10 in column B and column C"
   * (ca-540-sched-ca-inst-2025::sec::line-11-through-line-25::b08). Blank only
   * when both lines are blank: a column B adjustment alone (the HSA deduction)
   * makes line 27 negative.
   */
  "3.line.c27_subtractions": (form, info) =>
    partIWaits(info)
      ? undefined
      : line27Total(form["2.line.b10_subtractions"], form["3.line.c26_subtractions"]),
  "3.line.c27_additions": (form, info) =>
    partIWaits(info)
      ? undefined
      : line27Total(form["2.line.b10_additions"], form["3.line.c26_additions"]),
  // MANUAL EDIT: no combined-name fact exists; join first + last name.
  "0.header.name": (_, info) =>
    info.taxpayerFirstName && info.taxpayerLastName
      ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
      : undefined,
  "0.header.ssn": (_, info) => info.taxpayerSSN,
  "0.line.1a_federal": (form) => sum(form["form-1040.line.1a"]),
  /*
   * MANUAL EDIT: column A copies federal 1040 line 1f (Form 8839 line 31,
   * ftb-pub-737-2025::sec::line-1f::b01). Without Form 8839, the old reason.
   */
  "0.line.1f_federal": (form, info) =>
    info.mustFile?.["form-8839"]?.value === true
      ? numberOrBlank(form["form-1040.line.1f"])
      : // No input says this applies: a reader counts the gap as nothing (gapsOnRead.ts)
        assumedNone(LINE_1F_WITHOUT_8839),
  // Federal 1040 line 1c (Form 4137 line 4 and noncash tips); blank when it is.
  "0.line.1c_federal": (form) => numberOrBlank(form["form-1040.line.1c"]),
  // Federal 1040 line 1g, Form 8919 line 6 (ftb-pub-737-2025::sec::line-1g::b01); blank when it is.
  "0.line.1g_federal": (form) => numberOrBlank(form["form-1040.line.1g"]),
  "0.line.1z_federal": (form) =>
    sum(
      form["0.line.1a_federal"],
      form["0.line.1b_federal"],
      form["0.line.1c_federal"],
      form["0.line.1d_federal"],
      form["0.line.1e_federal"],
      form["0.line.1f_federal"],
      form["0.line.1g_federal"],
      form["0.line.1h_federal"],
    ),
  "0.line.3b_federal": (form) => sum(form["form-1040.line.3b"]),
  "0.line.7a_federal": (form) => sum(form["form-1040.line.7a"]),
  "0.line.7a_subtractions": (form, info) =>
    scheduleDCaAdjustment(form, info, "12a", LINE_7A_SUBTRACTIONS_GAP),
  "0.line.7a_additions": (form, info) =>
    scheduleDCaAdjustment(form, info, "12b", LINE_7A_ADDITIONS_GAP),
  "2.line.b10_federal": (form) =>
    sum(
      form["0.line.1z_federal"],
      form["0.line.2b_federal"],
      form["0.line.3b_federal"],
      form["0.line.4b_federal"],
      form["0.line.5b_federal"],
      form["0.line.6b_federal"],
      form["0.line.7a_federal"],
      form["0.line.b1_federal"],
      form["0.line.b2a_federal"],
      form["0.line.b3_federal"],
      form["0.line.b4_federal"],
      form["0.line.b5_federal"],
      form["0.line.b6_federal"],
      form["0.line.b7_federal"],
      form["2.line.b9a_federal"],
    ),
  // Line 27 col A equals federal AGI (form-1040 line 11b).
  "3.line.c27_federal": (form) =>
    sum(
      form["2.line.b10_federal"],
      form["3.line.c26_federal"] === undefined ? 0 : -form["3.line.c26_federal"],
    ),
  // MANUAL EDIT: col A copies 1040 line 3a (ca-540-sched-ca-inst-2025::sec::section-a-line-1a-through-line-7a-and-section-b-line-1-through-line-9a::b01).
  "0.line.3a_federal": (form) => numberOrBlank(form["form-1040.line.3a"]),
  /*
   * MANUAL EDIT: the Part II box: itemized for California while the federal
   * return took the standard deduction. Schedule A evaluated (line 17
   * present) with 1040 line 12e not equal to it, and Form 540 line 18 taking
   * the itemized total (line 30 = line 29)
   * (ca-540-sched-ca-inst-2025::sec::part-ii-adjustments-to-federal-itemized-deductions::b01).
   */
  "4.page2.itemize_ca_not_federal": (form) => {
    const scheduleALine17 = numberOrBlank(form["schedule-a.0.line.17_total_itemized_deductions"]);
    const federalDeduction = numberOrBlank(form["form-1040.line.12e"]);
    const line29 = form["5.page2.total_itemized_29"];
    const line30 = form["5.page2.total_itemized_30_standard_or_itemized"];
    if (scheduleALine17 === undefined || federalDeduction === undefined) return undefined;
    if (typeof line29 !== "number" || typeof line30 !== "number") return undefined;
    return federalDeduction !== scheduleALine17 && line30 === line29 ? true : undefined;
  },
  /*
   * MANUAL EDIT: Part II col A, lines 1–16, copies federal Schedule A line
   * for line (ca-540-sched-ca-inst-2025::sec::line-1-through-line-16::b01).
   * Blank when Schedule A is not filed.
   */
  "4.page2.medical_dental_expenses": (form) =>
    numberOrBlank(form["schedule-a.0.line.1_medical_dental_expenses"]),
  "4.page2.medical_agi_line11b": (form) => numberOrBlank(form["schedule-a.0.line.2_agi_from_1040"]),
  "4.page2.medical_agi_threshold": (form) =>
    numberOrBlank(form["schedule-a.0.line.3_agi_multiplied"]),
  "4.page2.medical_line4_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.4_net_medical_dental"]),
  "4.page2.taxes_5a_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.5a_state_local_income_or_sales_tax"]),
  // MANUAL EDIT: CA allows no state/local income or sales tax deduction: col B takes all of col A (ca-540-sched-ca-inst-2025::sec::line-5a-state-and-local-taxes::b01).
  "4.page2.taxes_5a_subtractions": (form) => numberOrBlank(form["4.page2.taxes_5a_federal"]),
  "4.page2.taxes_5b_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.5b_real_estate_taxes"]),
  "4.page2.taxes_5c_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.5c_personal_property_taxes"]),
  "4.page2.taxes_5d_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.5d_total_state_local_taxes"]),
  "4.page2.taxes_5e_federal": (form) => numberOrBlank(form["schedule-a.0.line.5e_salt_cap"]),
  // MANUAL EDIT: the form: "Enter the amount from line 5a, column B in line 5e, column B."
  "4.page2.taxes_5e_subtractions": (form) => numberOrBlank(form["4.page2.taxes_5a_subtractions"]),
  /*
   * MANUAL EDIT: CA does not conform to the federal SALT cap: col C takes the
   * amount over the cap, only when the cap applied
   * (ca-540-sched-ca-inst-2025::sec::line-5a-state-and-local-taxes::b01).
   */
  "4.page2.taxes_5e_additions": (form) => {
    const line5d = form["4.page2.taxes_5d_federal"];
    const line5e = form["4.page2.taxes_5e_federal"];
    if (typeof line5d !== "number" || typeof line5e !== "number") return undefined;
    return line5d > line5e ? line5d - line5e : undefined;
  },
  "4.page2.taxes_6_type": (form) => text(form["schedule-a.0.line.6_other_taxes_description"]),
  "4.page2.taxes_6_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.6_other_taxes_amount"]),
  "4.page2.taxes_7_federal": (form) => numberOrBlank(form["schedule-a.0.line.7_total_taxes"]),
  // Line 7: "Add line 5e and line 6" in each column (the form).
  "4.page2.taxes_7_subtractions": (form) =>
    sumOrBlank(form["4.page2.taxes_5e_subtractions"], form["4.page2.taxes_6_subtractions"]),
  "4.page2.taxes_7_additions": (form) =>
    sumOrBlank(form["4.page2.taxes_5e_additions"], form["4.page2.taxes_6_additions"]),
  "4.page2.interest_8a_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.8a_mortgage_interest_form1098"]),
  "4.page2.interest_8b_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.8b_mortgage_interest_not_form1098"]),
  "4.page2.interest_8c_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.8c_points_not_form1098"]),
  "4.page2.interest_8e_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.8e_total_mortgage_interest_points"]),
  "4.page2.interest_9_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.9_investment_interest"]),
  /*
   * MANUAL EDIT: line 9 col B/C come from FTB 3526 line 10, the difference
   * between its line 8 (CA deduction) and line 9 (federal Form 4952 line 8):
   * col C when CA allows more, col B when federal allows more
   * (ca-540-sched-ca-inst-2025::sec::line-9-investment-interest::b01,
   * ca-3526-inst-2025::sec::line-10::b01). Blank when FTB 3526 is not filed.
   */
  "4.page2.interest_9_subtractions": (form) => {
    const ca = form["form-3526.0.line.8_investment_interest_deduction"];
    const fed = form["form-3526.0.line.9_federal_4952_line_8"];
    if (typeof ca !== "number" || typeof fed !== "number") return undefined;
    return fed > ca ? numberOrBlank(form["form-3526.0.line.10_california_adjustment"]) : undefined;
  },
  "4.page2.interest_9_additions": (form) => {
    const ca = form["form-3526.0.line.8_investment_interest_deduction"];
    const fed = form["form-3526.0.line.9_federal_4952_line_8"];
    if (typeof ca !== "number" || typeof fed !== "number") return undefined;
    return ca > fed ? numberOrBlank(form["form-3526.0.line.10_california_adjustment"]) : undefined;
  },
  "4.page2.interest_10_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.10_total_interest"]),
  // Line 10: "Add line 8e and line 9" in each column (the form).
  "4.page2.interest_10_subtractions": (form) =>
    sumOrBlank(form["4.page2.interest_8e_subtractions"], form["4.page2.interest_9_subtractions"]),
  "4.page2.interest_10_additions": (form) =>
    sumOrBlank(form["4.page2.interest_8e_additions"], form["4.page2.interest_9_additions"]),
  "5.page2.charity_11_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.11_gifts_cash_check"]),
  "5.page2.charity_12_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.12_gifts_other_than_cash"]),
  "5.page2.charity_13_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.13_gifts_carryover"]),
  "5.page2.charity_14_federal": (form) => numberOrBlank(form["schedule-a.0.line.14_total_gifts"]),
  "5.page2.casualty_15_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.15_casualty_theft_loss"]),
  "5.page2.other_deductions_16_federal": (form) =>
    numberOrBlank(form["schedule-a.0.line.16_other_itemized_deductions_amount"]),
  // Line 17: "Add lines 4, 7, 10, 14, 15, and 16 in columns A, B, and C" (the form).
  "5.page2.total_itemized_17_federal": (form) =>
    sumOrBlank(
      form["4.page2.medical_line4_federal"],
      form["4.page2.taxes_7_federal"],
      form["4.page2.interest_10_federal"],
      form["5.page2.charity_14_federal"],
      form["5.page2.casualty_15_federal"],
      form["5.page2.other_deductions_16_federal"],
    ),
  "5.page2.total_itemized_17_subtractions": (form) =>
    sumOrBlank(
      form["4.page2.taxes_7_subtractions"],
      form["4.page2.interest_10_subtractions"],
      form["5.page2.charity_14_subtractions"],
      form["5.page2.casualty_15_subtractions"],
      form["5.page2.other_deductions_16_subtractions"],
    ),
  "5.page2.total_itemized_17_additions": (form) =>
    sumOrBlank(
      form["4.page2.medical_line4_additions"],
      form["4.page2.taxes_7_additions"],
      form["4.page2.interest_10_additions"],
      form["5.page2.charity_14_additions"],
      form["5.page2.casualty_15_additions"],
      form["5.page2.other_deductions_16_additions"],
    ),
  // Line 18: "Combine line 17 column A less column B plus column C" (the form).
  "5.page2.total_itemized_18_combined": (form) => {
    const colA = form["5.page2.total_itemized_17_federal"];
    const colB = form["5.page2.total_itemized_17_subtractions"];
    const colC = form["5.page2.total_itemized_17_additions"];
    if (colA === undefined && colB === undefined && colC === undefined) return undefined;
    return sum(colA, colB === undefined ? 0 : -colB, colC);
  },
  /*
   * MANUAL EDIT: lines 22–25, the job-expenses block CA keeps
   * (ca-540-sched-ca-inst-2025::sec::line-19-through-line-22-job-expenses-and-certain-miscellaneous-deductions::b01).
   * Lines 23 and 24 fill from federal AGI once Part II is in use, which
   * needs a completed federal Schedule A
   * (ca-540-sched-ca-inst-2025::sec::part-ii-adjustments-to-federal-itemized-deductions::b01).
   * Line 25 is blank until line 22 has a value.
   */
  /*
   * MANUAL EDIT: line 21, "Other Expenses": the amount paid to manage or
   * protect property held for earning income, with its type beside it
   * (ca-540-sched-ca-inst-2025::sec::line-21-other-expenses::b01). The
   * engine knows one kind, the investment fees the taxpayer states; safe
   * deposit boxes, legal fees and claim-of-right repayments have no fact.
   */
  "5.page2.job_expenses_21_amount": (form, info) => {
    // Part II is in use only with a completed Schedule A (the same gate as line 23).
    if (form["schedule-a.0.line.17_total_itemized_deductions"] === undefined) return undefined;
    return info.caInvestmentFees !== undefined && info.caInvestmentFees > 0
      ? roundDollars(info.caInvestmentFees)
      : undefined;
  },
  "5.page2.job_expenses_21_type": (form) =>
    form["5.page2.job_expenses_21_amount"] === undefined ? undefined : "Investment fees",
  "5.page2.job_expenses_22_total": (form) =>
    sumOrBlank(
      form["5.page2.job_expenses_19"],
      form["5.page2.job_expenses_20"],
      form["5.page2.job_expenses_21_amount"],
    ),
  "5.page2.job_expenses_23_agi": (form) => {
    if (form["schedule-a.0.line.17_total_itemized_deductions"] === undefined) return undefined;
    return numberOrBlank(form["form-1040.line.11b"]);
  },
  "5.page2.job_expenses_24_threshold": (form) => {
    const agi = form["5.page2.job_expenses_23_agi"];
    return typeof agi === "number" ? atLeast(0, roundDollars(agi * CA_MISC_FLOOR_RATE)) : undefined;
  },
  "5.page2.job_expenses_25_net": (form) => {
    const line22 = form["5.page2.job_expenses_22_total"];
    if (typeof line22 !== "number") return undefined;
    return atLeast(0, line22 - sum(form["5.page2.job_expenses_24_threshold"]));
  },
  // Line 26: "Add line 18 and line 25" (the form).
  "5.page2.total_itemized_26": (form) =>
    sumOrBlank(form["5.page2.total_itemized_18_combined"], form["5.page2.job_expenses_25_net"]),
  // Line 28: "Combine line 26 and line 27" (the form). Line 27 may be negative.
  "5.page2.total_itemized_28": (form) =>
    sumOrBlank(form["5.page2.total_itemized_26"], form["5.page2.other_adjustments_27_amount"]),
  /*
   * MANUAL EDIT: line 28 when federal AGI is at or under the filing-status
   * threshold, else the Itemized Deductions Worksheet
   * (ca-540-sched-ca-inst-2025::sec::line-29-california-itemized-deductions::b02).
   * Form 540 line 13 is federal AGI, form-1040 line 11b.
   */
  "5.page2.total_itemized_29": (form, info) => {
    const line28 = form["5.page2.total_itemized_28"];
    if (typeof line28 !== "number" || !info.filingStatus) return undefined;
    const federalAgi = form["form-1040.line.11b"];
    if (typeof federalAgi !== "number") return undefined;
    return caItemizedLine29({
      line28,
      federalAgi,
      filingStatus: info.filingStatus,
      scheduleALine4: form["schedule-a.0.line.4_net_medical_dental"],
      scheduleALine9: form["schedule-a.0.line.9_investment_interest"],
      scheduleALine15: form["schedule-a.0.line.15_casualty_theft_loss"],
      scheduleALine16: form["schedule-a.0.line.16_other_itemized_deductions_amount"],
      gamblingLossesOnLine16: gamblingLossesOnScheduleALine16(
        info.gamblingLosses,
        form["schedule-1.0.line.8b"],
      ),
    });
  },
  // MANUAL EDIT: the larger of the CA standard deduction and line 29. Form 540 line 18 reads this field.
  "5.page2.total_itemized_30_standard_or_itemized": (form, info) => {
    if (!info.filingStatus) return undefined;
    const stdDed = lookupStandardDeduction("state-ca", 2025, info.filingStatus);
    if (stdDed === undefined) return undefined;
    const line29 = form["5.page2.total_itemized_29"];
    return atLeast(stdDed, typeof line29 === "number" ? line29 : 0);
  },
});

// MANUAL EDIT: the FTB 3504 exemption on lines 1a, 1z, 8z, 10 and Part II lines 24 and 29 (tribalExemption.ts).
export const SCHEDULE_CA_BINDINGS: Bindings = withTribalExemption(BINDINGS_BEFORE_FTB_3504);

/*
 * Every field has a rule: a case the engine cannot figure is unsupported(reason)
 * inside its binding. Schedule CA (540NR) reads this list (fromScheduleCa.ts).
 */
export const SCHEDULE_CA_UNSUPPORTED: NonNullable<
  FormSpec<ScheduleCa, ScheduleCaFilingInfo>["unsupported"]
> = {};

export function register(): void {
  // MANUAL EDIT: an RDP filing takes column A from Schedule RDP (rdpColumnA.ts).
  const spec = withRdpColumnA(SCHEDULE_CA_BINDINGS, SCHEDULE_CA_UNSUPPORTED);
  defineForm<ScheduleCa, ScheduleCaFilingInfo>("schedule-ca", {
    bindings: spec.bindings,
    unsupported: spec.unsupported,
  });
}
