/* Form 1040 adjustments, AGI and deductions: lines 10 to 15. */

import type { FormAccessor } from "../../defineForm.js";
import { sumWhenAllKnown } from "../../lineAmount.js";
import { atLeast, numberOrBlank, sum } from "../../money.js";
import { deductionGap, standardDeductionShare } from "../4563/receivers.js";
import { nonresidentAlienGap } from "../4563/results.js";
import {
  puertoRicoDeductionGap,
  puertoRicoStandardDeduction,
} from "../schedule-8812/puertoRico.js";
import { excessInclusionFloor } from "../schedule-e/excessInclusion.js";
import {
  age65Box,
  awaitsSchedule1A,
  dualStatusAlien,
  spouseBoxesCount,
  standardDeductionOnReturn,
} from "./deductions.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import type { Form1040 } from "./types.js";

type Form = FormAccessor<Form1040>;

// MANUAL EDIT: line 10 = Schedule 1 line 26; blank when Schedule 1 is not filed.
export function line10(form: Form) {
  const value = form["schedule-1.1.line.26"];
  return typeof value === "number" ? value : undefined;
}

/*
 * MANUAL EDIT: line 9 less line 10, blank while either waits (sumWhenAllKnown).
 * Line 10 waits while Schedule 1 files and its line 26 is blank; with no
 * Schedule 1 there is nothing to subtract.
 */
export function line11a(form: Form, info: Form1040FilingInfo) {
  const totalIncome = numberOrBlank(form["line.9"]);
  const line10 = numberOrBlank(form["line.10"]);
  const scheduleOne = info.mustFile?.["schedule-1"]?.value === true;
  const adjustments = line10 ?? (scheduleOne ? undefined : 0);
  return sumWhenAllKnown(totalIncome, adjustments === undefined ? undefined : -adjustments);
}

// MANUAL EDIT: a copy of line 11a, blank while it is blank.
export const line11b = (form: Form) => form["line.11a"];

/*
 * "If you or your spouse (if you are married and filing a joint return) can be
 * claimed as a dependent on someone else’s return, check the appropriate
 * box(es) on line 12a" (irs-1040-inst-2025::sec::tax-and-credits::b01). The
 * answer is shared with Form 540 and the other forms that ask it
 * (claimable/claimableAsDependent.ts). It is asked only with a sign that
 * someone could claim a person on the return (claimable-1); blank while it
 * waits, and blank with no sign and no answer (no one can claim the filer).
 */
export const line12aYouAsDependent = (_: unknown, info: Form1040FilingInfo) =>
  info.form1040Answers?.claimableTaxpayer === true ? true : undefined;

export const line12aSpouseAsDependent = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_jointly" && info.form1040Answers?.claimableSpouse === true
    ? true
    : undefined;

/* Line 12c (the catalog's line.12b_dual_status_alien): the stated answer (deductions.ts). */
export const line12cDualStatusAlien = (_: unknown, info: Form1040FilingInfo) =>
  dualStatusAlien(info) ? true : undefined;

export const line12bSpouseItemizesSeparate = (_: unknown, info: Form1040FilingInfo) =>
  info.filingStatus === "married_filing_separately" && info.spouseItemizesSeparately === true
    ? true
    : undefined;

// MANUAL EDIT: not for a taxpayer who died in 2025 before reaching 65 (deductions.ts).
export const line12dYouBornBeforeJan2_1961 = (_: unknown, info: Form1040FilingInfo) =>
  age65Box(info, "taxpayer") === true ? true : undefined;

/*
 * MANUAL EDIT: "were blind at the end of 2025, check the appropriate box(es)
 * on line 12d" (irs-1040-inst-2025::sec::line-12d::b01). The spouse boxes
 * follow spouseBoxesCount (deductions.ts), as for the age box.
 */
export const line12dYouBlind = (_: unknown, info: Form1040FilingInfo) =>
  info.taxpayerBlind ? true : undefined;

/*
 * MANUAL EDIT: a joint return, or a separate return whose spouse had no
 * income and files no return; not for a spouse who died in 2025 before
 * reaching 65 (deductions.ts).
 */
export const line12dSpouseBornBeforeJan2_1961 = (_: unknown, info: Form1040FilingInfo) =>
  spouseBoxesCount(info) && age65Box(info, "spouse") === true ? true : undefined;

export const line12dSpouseBlind = (_: unknown, info: Form1040FilingInfo) =>
  spouseBoxesCount(info) && info.spouseBlind ? true : undefined;

/*
 * MANUAL EDIT: line 12e is the standard deduction, Schedule A line 17, or
 * the increased standard deduction on Schedule A line 16.
 * A filer someone can claim as a dependent takes the dependents' worksheet (deductions.ts).
 */
export function line12e(form: Form, info: Form1040FilingInfo) {
  // MANUAL EDIT: with Form 4563, a nonresident alien has no standard deduction (federal/4563/results.ts).
  const alien = nonresidentAlienGap(info);
  if (alien) return alien;
  // MANUAL EDIT: with Puerto Rico income excluded, these are shared too (schedule-8812/puertoRico.ts).
  const shareGap = (itemized: boolean) =>
    deductionGap(info, itemized) ?? puertoRicoDeductionGap(info);
  if (info.useItemizedDeductions === true) {
    const itemized = form["schedule-a.0.line.17_total_itemized_deductions"];
    return shareGap(true) ?? (typeof itemized === "number" ? itemized : undefined);
  }
  // MANUAL EDIT: Exception 5 (irs-1040-inst-2025::sec::line-12c-2::b01): Schedule A line 16.
  if (info.increasedStandardDeduction !== false) {
    const increased = form["schedule-a.0.line.16_other_itemized_deductions_amount"];
    return shareGap(false) ?? numberOrBlank(increased);
  }
  /*
   * MANUAL EDIT: with Form 4563 or Puerto Rico income excluded, the share of gross income subject to U.S. tax (Pub. 570, chapter 4).
   * MANUAL EDIT: lines 12a and 12c pick the dependents' worksheet or zero (deductions.ts).
   */
  const share = standardDeductionShare(form, info, standardDeductionOnReturn(form, info));
  return puertoRicoStandardDeduction(form, info, share);
}

// MANUAL EDIT: line 13a = Form 8995 line 15 or Form 8995-A line 39; at most one files (whichForm.ts).
export function line13a(form: Form) {
  const value = form["form-8995.0.line.15"] ?? form["form-8995-a.1.line.39"];
  return typeof value === "number" ? value : undefined;
}

/*
 * MANUAL EDIT: line 13b = Schedule 1-A line 38; blank when Schedule 1-A is not filed.
 * Employee cash tips may be qualified tips (irs-1040-inst-2025::sec::part-ii::b01):
 * Schedule 1-A asks which are, and waits for the answer (schedule-1-a/answers.ts).
 */
export function line13b(form: Form) {
  const value = form["schedule-1-a.1.line.38_total_additional_deductions"];
  return typeof value === "number" ? value : undefined;
}

/*
 * Blank when 12e is blank: sum() would count it as 0 and overstate
 * taxable income. Also blank while Schedule 1-A is filed but 13b is blank,
 * and while Form 8995 or 8995-A is filed but 13a (its line 15 or 39) is blank
 * (irs-1040-inst-2025::sec::line-13a::b01, irs-8995-inst-2025::sec::line-15::b01,
 * irs-8995a-inst-2025::sec::line-39::b01).
 */
export function line14(form: Form, info: Form1040FilingInfo) {
  const filesQbiForm =
    info.mustFile?.["form-8995"]?.value === true || info.mustFile?.["form-8995-a"]?.value === true;
  if (
    form["line.12e"] === undefined ||
    awaitsSchedule1A(info, form["line.13b"]) ||
    (filesQbiForm && form["line.13a"] === undefined)
  ) {
    return undefined;
  }
  return sum(form["line.12e"], form["line.13a"], form["line.13b"]);
}

/*
 * Blank when line 14 is blank: sum() would read it as 0 and tax all of 11b.
 * MANUAL EDIT: also blank when 11b is blank; sum() would give 0 taxable income.
 * MANUAL EDIT: a REMIC's excess inclusion, Schedule E line 38 column (c), is the
 * smallest taxable income. Blank while it waits.
 * DECISION (2026-12-01, by the author, schedule-e-1): the form face says "Subtract
 * line 14 from line 11b. If zero or less, enter -0-" (irs-1040-face-2025::sec::face-page-2::b01);
 * Schedule E's instructions say "If the amount in column (c) is larger than your
 * taxable income would otherwise be, enter the amount from column (c) on Form 1040
 * ... line 15" (irs-1040se-inst-2025::sec::part-iv-2::b01). The engine follows
 * Schedule E: the Form 1040 instructions are silent on it, and section 860E(a)(1)
 * (usc-26-2025::sec::s860e::a-1) sets the same floor.
 */
export function line15(form: Form, info: Form1040FilingInfo) {
  if (form["line.11b"] === undefined || form["line.14"] === undefined) return undefined;
  const otherwise = atLeast(0, sum(form["line.11b"], -form["line.14"]));
  const floor = excessInclusionFloor(info);
  if (floor === "waits") return undefined;
  return floor === undefined ? otherwise : atLeast(floor, otherwise);
}
