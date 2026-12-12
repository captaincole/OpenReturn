import { reached65ByDeath } from "../../birthDate.js";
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
 * filer who is blind (irs-1040-inst-2025::sec::line-16::b04). The spouse's
 * boxes count on a joint return, and on a separate return when the spouse had
 * no income and files no return (spouseBoxes). Undefined while an answer waits.
 */
export function standardDeduction(info: Form1040FilingInfo): number | undefined {
  if (info.filingStatus === "married_filing_separately") {
    if (info.spouseItemizesSeparately === undefined) return undefined;
    if (info.spouseItemizesSeparately) return 0;
  }
  const boxes = line12dBoxes(info);
  if (!info.filingStatus || boxes === undefined) return undefined;
  const base = lookupStandardDeduction("federal", 2025, info.filingStatus);
  const extra = lookupAdditionalStandardDeduction(2025, info.filingStatus);
  return base === undefined || extra === undefined ? undefined : base + boxes * extra;
}

type BoxInputs = Pick<
  Form1040FilingInfo,
  | "filingStatus"
  | "taxpayerBornBeforeJan2_1961"
  | "spouseBornBeforeJan2_1961"
  | "taxpayerDateOfBirth"
  | "spouseDateOfBirth"
  | "taxpayerBlind"
  | "spouseBlind"
  | "datesOfDeath"
  | "form1040Answers"
>;

type Person = "taxpayer" | "spouse";

/*
 * Line 12d's age box for one person: born before January 2, 1961, unless the
 * person died in 2025 before reaching 65. "If your spouse was born before
 * January 2, 1961, but died in 2025 before reaching age 65, don't check the
 * box" (irs-1040-inst-2025::sec::line-12d::b01); for a taxpayer who died,
 * "consider the taxpayer to be 65 or older at the end of 2025 only if they
 * were 65 or older at the time of death" (Pub. 501, Death of taxpayer, which
 * line-12d::b02 points to). Undefined while the date of birth is missing.
 */
export function age65Box(info: BoxInputs, person: Person): boolean | undefined {
  const taxpayer = person === "taxpayer";
  const born = taxpayer ? info.taxpayerBornBeforeJan2_1961 : info.spouseBornBeforeJan2_1961;
  const death = info.datesOfDeath?.[person];
  if (born !== true || death === undefined) return born;
  return reached65ByDeath(taxpayer ? info.taxpayerDateOfBirth : info.spouseDateOfBirth, death);
}

/*
 * The spouse's boxes count on a joint return, and on a separate return "if
 * your spouse had no income, isn't filing a return, and can't be claimed as a
 * dependent on another person's return" (irs-1040-inst-2025::sec::line-12d::b01;
 * section 63(f)(1)(B) with 151(b)). "Don't check any boxes for your spouse if
 * your filing status is head of household" (same block).
 */
export function spouseBoxesCount(info: BoxInputs): boolean {
  if (info.filingStatus === "married_filing_jointly") return true;
  return (
    info.filingStatus === "married_filing_separately" &&
    info.form1040Answers?.separateSpouseNoIncome === true
  );
}

/*
 * The spouse's boxes, 0 to 2. On a separate return the no-income answer
 * waits only when the spouse could check a box: not known to be under 65, or
 * blind. Undefined while an answer waits.
 */
function spouseBoxes(info: BoxInputs): number | undefined {
  const status = info.filingStatus;
  if (status !== "married_filing_jointly" && status !== "married_filing_separately") return 0;
  const noBoxPossible = info.spouseBornBeforeJan2_1961 === false && !info.spouseBlind;
  if (status === "married_filing_separately" && noBoxPossible) return 0;
  if (
    status === "married_filing_separately" &&
    info.form1040Answers?.separateSpouseNoIncome === undefined
  ) {
    return undefined;
  }
  if (!spouseBoxesCount(info)) return 0;
  const age = age65Box(info, "spouse");
  if (age === undefined) return undefined;
  return (age ? 1 : 0) + (info.spouseBlind ? 1 : 0);
}

/* The boxes checked on line 12d; undefined while an answer waits. */
function line12dBoxes(info: BoxInputs): number | undefined {
  const taxpayerAge = age65Box(info, "taxpayer");
  const spouse = spouseBoxes(info);
  if (taxpayerAge === undefined || spouse === undefined) return undefined;
  return (taxpayerAge ? 1 : 0) + (info.taxpayerBlind ? 1 : 0) + spouse;
}

/* Line 12a: someone can claim the taxpayer, or on a joint return the spouse, as a dependent. */
export function claimableOnReturn(info: Form1040FilingInfo): boolean {
  const found = info.form1040Answers;
  const joint = info.filingStatus === "married_filing_jointly";
  return found?.claimableTaxpayer === true || (joint && found?.claimableSpouse === true);
}

/*
 * Line 12c: "If you were a dual-status alien, check the box on line 12c"
 * (irs-1040-inst-2025::sec::line-12c::b01): the stated answer, or on a single
 * return the EIC's nonresident alien answer (answers.ts, dualStatus).
 */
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
  if (info.form1040Answers?.dualStatusAlienWaits === true) return undefined;
  const chart = standardDeduction(info);
  // Line 12a's answer waits (claimable-1); a deduction of zero does not read it.
  if (chart !== 0 && info.form1040Answers?.claimableWaits === true) return undefined;
  const status = info.filingStatus;
  if (chart === undefined || chart === 0 || !claimableOnReturn(info) || !status) return chart;
  const base = lookupStandardDeduction("federal", 2025, status);
  const boxes = line12dBoxes(info);
  if (base === undefined || boxes === undefined) return undefined;
  return dependentStandardDeduction({
    earnedIncome: worksheetEarnedIncome(form),
    base,
    status,
    boxes,
  });
}

/*
 * Line 14 adds 13b (Schedule 1-A line 38). While Schedule 1-A is filed but
 * line 38 is blank, line 14 waits: adding 0 would understate the deduction.
 */
export function awaitsSchedule1A(info: Form1040FilingInfo, line13b: unknown): boolean {
  return info.mustFile?.["schedule-1-a"]?.value === true && typeof line13b !== "number";
}
