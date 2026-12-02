import {
  lookupAdditionalStandardDeduction,
  lookupStandardDeduction,
} from "../../data/standardDeduction.js";
import type { FormAccessor } from "../../defineForm.js";
import { sum } from "../../money.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import { dependentStandardDeduction } from "./lines.js";
import type { Form1040 } from "./types.js";

/*
 * 1040 inst. line 12e, Exception 2: MFS and the spouse itemizes → zero.
 * Exception 4 chart: one box per filer born before Jan 2, 1961, and one per
 * filer who is blind (irs-1040-inst-2025::sec::line-16::b04). MANUAL EDIT: the
 * spouse boxes count on joint returns only (irs-1040-inst-2025::sec::line-12d::b01);
 * the MFS case (a spouse with no income who files no return) is not modeled.
 */
export function standardDeduction(info: Form1040FilingInfo): number | undefined {
  if (info.filingStatus === "married_filing_separately") {
    if (info.spouseItemizesSeparately === undefined) return undefined;
    if (info.spouseItemizesSeparately) return 0;
  }
  if (!info.filingStatus || info.taxpayerBornBeforeJan2_1961 === undefined) return undefined;
  const base = lookupStandardDeduction("federal", 2025, info.filingStatus);
  const joint = info.filingStatus === "married_filing_jointly";
  if (joint && info.spouseBornBeforeJan2_1961 === undefined) return undefined;
  const boxes = line12dBoxes(info);
  const extra = lookupAdditionalStandardDeduction(2025, info.filingStatus);
  return base === undefined || extra === undefined ? undefined : base + boxes * extra;
}

type BoxInputs = Pick<
  Form1040FilingInfo,
  | "filingStatus"
  | "taxpayerBornBeforeJan2_1961"
  | "spouseBornBeforeJan2_1961"
  | "taxpayerBlind"
  | "spouseBlind"
>;

/* The boxes checked on line 12d; the spouse's count on a joint return only. */
function line12dBoxes(info: BoxInputs): number {
  const joint = info.filingStatus === "married_filing_jointly";
  return (
    (info.taxpayerBornBeforeJan2_1961 ? 1 : 0) +
    (joint && info.spouseBornBeforeJan2_1961 ? 1 : 0) +
    (info.taxpayerBlind ? 1 : 0) +
    (joint && info.spouseBlind ? 1 : 0)
  );
}

/* Line 12a: someone can claim the taxpayer, or on a joint return the spouse, as a dependent. */
export function claimableOnReturn(info: Form1040FilingInfo): boolean {
  const found = info.form1040Answers;
  const joint = info.filingStatus === "married_filing_jointly";
  return found?.claimableTaxpayer === true || (joint && found?.claimableSpouse === true);
}

/* Line 12c: "If you were a dual-status alien, check the box on line 12c" (irs-1040-inst-2025::sec::line-12c::b01). */
export const dualStatusAlien = (info: Form1040FilingInfo) =>
  info.form1040Answers?.dualStatusAlien === true;

/*
 * The worksheet's earned income: "the total of the amount(s) you reported on
 * Form 1040 or 1040-SR, line 1z, and Schedule 1, lines 3, 6, 8r, 8t, and 8u
 * minus the amount, if any, on Schedule 1, line 15"
 * (irs-1040-inst-2025::sec::line-16::b04).
 */
function worksheetEarnedIncome(form: FormAccessor<Form1040>): number {
  return sum(
    form["line.1z"],
    form["schedule-1.0.line.3"],
    form["schedule-1.0.line.6"],
    form["schedule-1.0.line.8r"],
    form["schedule-1.0.line.8t"],
    form["schedule-1.0.line.8u"],
    -sum(form["schedule-1.1.line.15"]),
  );
}

/*
 * The standard deduction of line 12e. "Exception 3—Dual-status alien ... If
 * you checked the box on line 12c, your standard deduction is zero"
 * (irs-1040-inst-2025::sec::line-12c-2::b01). "Exception 1—Dependent. Line 12a.
 * If you checked a box on line 12a, use the Standard Deduction Worksheet for
 * Dependents" (::exception-1-dependent-line-12a-if::b01; lines.ts). Exception 2
 * (the spouse itemizes) stays zero. Otherwise the chart (standardDeduction).
 */
export function standardDeductionOnReturn(
  form: FormAccessor<Form1040>,
  info: Form1040FilingInfo,
): number | undefined {
  if (dualStatusAlien(info)) return 0;
  const chart = standardDeduction(info);
  const status = info.filingStatus;
  if (chart === undefined || chart === 0 || !claimableOnReturn(info) || !status) return chart;
  const base = lookupStandardDeduction("federal", 2025, status);
  if (base === undefined) return undefined;
  return dependentStandardDeduction({
    earnedIncome: worksheetEarnedIncome(form),
    base,
    status,
    boxes: line12dBoxes(info),
  });
}

/*
 * Line 14 adds 13b (Schedule 1-A line 38). While Schedule 1-A is filed but
 * line 38 is blank, line 14 waits: adding 0 would understate the deduction.
 */
export function awaitsSchedule1A(info: Form1040FilingInfo, line13b: unknown): boolean {
  return info.mustFile?.["schedule-1-a"]?.value === true && typeof line13b !== "number";
}
