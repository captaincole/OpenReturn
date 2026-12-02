/*
 * Form 1040 line 27a's outcome from the return's lines, for every form that
 * needs it: line 27a and 27c, and Schedule 8812 line 24, which must tell "no
 * EIC" (line 27a blank, counts as 0) from "EIC still waiting". Lines are read
 * by full field id, so any form's accessor works.
 */

import type { FormAccessor } from "../../defineForm.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import type { ScheduleEFilingInfo } from "../schedule-e/filingInfo.js";
import type { ScheduleSEFilingInfo } from "../schedule-se/filingInfo.js";
import { earnedIncomeCredit, type EicOutcome } from "./credit.js";
import { worksheet1 } from "./worksheet1.js";

type Lines = FormAccessor<object>;

export const COMBAT_PAY_ELECTION_GAP =
  "Nontaxable combat pay (W-2 box 12 code Q) counts in EIC earned income only by election, and no fact records the election.";
export const MEDICAID_WAIVER_CHOICE_GAP =
  "Nontaxable Medicaid waiver payments (Schedule 1 line 8s) leave earned income unless the filer chooses to include them, and no fact records the choice.";
export const STATUTORY_EMPLOYEE_GAP =
  "Worksheet B Part 3 for a statutory employee (W-2 box 13) is not modeled.";

/** The slots the outcome reads; Form 1040's and Schedule 8812's filing info both have them. */
export type EicOutcomeInfo = Pick<
  Form1040FilingInfo,
  | "mustFile"
  | "filingStatus"
  | "taxpayerSSN"
  | "spouseSSN"
  | "taxpayerDateOfBirth"
  | "spouseDateOfBirth"
  | "earnedIncomeCredit"
  | "w2NontaxableCombatPay"
  | "scheduleCNetProfit"
  | "rentalProperties"
  | "form8814Totals"
> &
  // MANUAL EDIT: Worksheet 1 adds Schedule E's K-1s (worksheet1.ts).
  Pick<ScheduleEFilingInfo, "passThroughEntities" | "partIInUse"> &
  // MANUAL EDIT: Worksheet B Part 2 adds the farms (Schedule SE's resolver sums them).
  Pick<
    ScheduleSEFilingInfo,
    "farmNetProfit" | "farmNetProfitGap" | "farmNetProfitWaits" | "scheduleCNetProfitWaits"
  >;

/* Schedule 1 line 8s: the nontaxable Medicaid waiver payments in Form 1040 line 1a. */
const medicaidWaiver = (form: Lines): number => sum(form["schedule-1.0.line.8s"]);

/*
 * Step 5 line 5 (irs-1040-inst-2025::sec::step-5::b01): line 1z, less "the
 * Medicaid waiver payment amounts excluded from income on Schedule 1, line 8s,
 * unless you choose to include these amounts in earned income", plus
 * nontaxable combat pay if elected. No fact holds either choice, so a line 8s
 * amount or a W-2 with code Q is a gap; line 1z less line 8s, the amount
 * without either choice, is the least it can be.
 * MANUAL EDIT: church employees take off the wages "also reported on Schedule SE,
 * Part I, line 5a" (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b01);
 * Worksheet B line 1b adds them back. Clergy wages on Schedule SE line 2 are not modeled.
 */
function step5EarnedIncome(form: Lines, info: EicOutcomeInfo): number | undefined {
  if (info.w2NontaxableCombatPay !== undefined || medicaidWaiver(form) > 0) return undefined;
  const line1z = numberOrBlank(form["form-1040.line.1z"]);
  return line1z === undefined ? undefined : line1z - sum(form["schedule-se.0.line.5a"]);
}

/*
 * Worksheet B line 4b (irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b01
 * to ::b03). Part 1 for a Schedule SE filer: SE line 3, plus lines 4b and 5a,
 * less line 13. Part 2 for a business or farm that files no Schedule SE:
 * Schedule F line 34 (line 2a) and Schedule C line 31 (line 2b). Schedule K-1
 * box 14 and statutory employees (Part 3) are not modeled, so a statutory
 * employee is a gap.
 */
function worksheetBEarnedIncome(
  form: Lines,
  info: EicOutcomeInfo,
  line4a: number | undefined,
): number | undefined {
  const seFiles = info.mustFile?.["schedule-se"]?.value;
  if (seFiles === undefined || line4a === undefined) return undefined;
  if (info.earnedIncomeCredit?.statutoryEmployee !== false) return undefined;
  if (!seFiles) {
    // MANUAL EDIT: line 2a takes Schedule F line 34, line 2b Schedule C line 31 (::bworksheet-2025-eic-line-27a::b02).
    if (info.farmNetProfitWaits === true || info.farmNetProfitGap) return undefined;
    if (info.scheduleCNetProfit === undefined && info.farmNetProfit === undefined) return undefined;
    if (info.scheduleCNetProfitWaits === true) return undefined;
    return (
      roundDollars(info.scheduleCNetProfit ?? 0) + roundDollars(info.farmNetProfit ?? 0) + line4a
    );
  }
  // MANUAL EDIT: with only church employee income, Schedule SE skips line 3 and enters -0- on line 4c: line 1a is 0.
  const seLine4c = numberOrBlank(form["schedule-se.0.line.4c"]);
  const line1a =
    numberOrBlank(form["schedule-se.0.line.3"]) ?? (seLine4c === undefined ? undefined : 0);
  const line1d = numberOrBlank(form["schedule-se.0.line.13"]);
  if (line1a === undefined || line1d === undefined) return undefined;
  const line1c = sum(line1a, form["schedule-se.0.line.4b"], form["schedule-se.0.line.5a"]);
  return line1c - line1d + line4a;
}

/* Why earned income cannot be figured: the combat pay election, the Medicaid waiver choice, or Worksheet B Part 3. */
function earnedIncomeGap(
  form: Lines,
  info: EicOutcomeInfo,
  worksheetB: boolean,
): string | undefined {
  if (info.w2NontaxableCombatPay !== undefined) return COMBAT_PAY_ELECTION_GAP;
  if (medicaidWaiver(form) > 0) return MEDICAID_WAIVER_CHOICE_GAP;
  if (worksheetB && info.earnedIncomeCredit?.statutoryEmployee === true) {
    return STATUTORY_EMPLOYEE_GAP;
  }
  return undefined;
}

/*
 * Line 27a's steps (irs-1040-inst-2025, lines 27a–27c). Step 2, question 4: a
 * Schedule E sends the filer to Pub. 596 Worksheet 1. Step 5, question 2: a
 * business, or a Schedule SE whose filing is still open, sends the filer to
 * Worksheet B.
 */
export function eicOutcome(form: Lines, info: EicOutcomeInfo): EicOutcome {
  const answers = info.earnedIncomeCredit;
  if (answers === undefined) return { kind: "waiting" };
  const worksheetB = answers.selfEmployed || info.mustFile?.["schedule-se"]?.value !== false;
  const earned = (step5: number | undefined) =>
    worksheetB ? worksheetBEarnedIncome(form, info, step5) : step5;
  const line1z = numberOrBlank(form["form-1040.line.1z"]);
  // MANUAL EDIT: less Schedule SE line 5a, as in step5EarnedIncome, so Worksheet B line 1b does not add it twice; less line 8s (Step 5 line 2).
  const lowestStep5 =
    line1z === undefined
      ? undefined
      : line1z - sum(form["schedule-se.0.line.5a"]) - medicaidWaiver(form);
  // Step 2: "If line 7a is a loss, enter -0-."
  const investmentIncome = sum(
    form["form-1040.line.2a"],
    form["form-1040.line.2b"],
    form["form-1040.line.3b"],
    atLeast(0, form["form-1040.line.7a"]),
  );
  return earnedIncomeCredit(
    {
      filingStatus: info.filingStatus,
      agi: numberOrBlank(form["form-1040.line.11b"]),
      investmentIncome,
      worksheet1: worksheet1(form, info, investmentIncome),
      earnedIncome: earned(step5EarnedIncome(form, info)),
      earnedIncomeAtLeast: earned(lowestStep5),
      earnedIncomeGap: earnedIncomeGap(form, info, worksheetB),
      worksheetB,
      taxpayerSsn: info.taxpayerSSN,
      spouseSsn: info.spouseSSN,
      taxpayerDob: info.taxpayerDateOfBirth,
      spouseDob: info.spouseDateOfBirth,
    },
    answers,
  );
}
