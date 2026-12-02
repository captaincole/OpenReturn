import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form4972FilingInfo } from "../4972/filingInfo.js";
import type { Form8814FilingInfo } from "../8814/filingInfo.js";
import type { ScheduleAFilingInfo } from "../schedule-a/filingInfo.js";

/*
 * Lines 2a and 3: the increased standard deduction mode, and the standard
 * deduction it lists. Line 2g: Form 8814's private activity bond interest.
 * Line 10: the Form 4972 tax that 1040 line 16 holds. Line 4: Schedule E's
 * REMICs, whose excess inclusion is its floor.
 */
export interface Form6251FilingInfo
  extends
    BaseFilingInfo,
    Pick<ScheduleAFilingInfo, "increasedStandardDeduction">,
    Pick<Form1040FilingInfo, "spouseItemizesSeparately" | "remicResidualInterests">,
    Pick<Form8814FilingInfo, "form8814Totals">,
    Pick<Form4972FilingInfo, "form4972Tax">,
    Form1116FilingInfo {
  /** Line 2a: the return itemizes (decisions.itemize_vs_standard); undefined means 1040 line 12e. */
  itemizesDeductions?: boolean;
  /** Line 2c: last year's AMT Form 4952 line 7 (investment_interest.amt_disallowed_carryover). */
  amtDisallowedInterestCarryover?: number;
  /** Line 2g: 1099-INT box 9 plus 1099-DIV box 13; undefined with neither form. */
  privateActivityBondInterest?: number;
  /** Line 2i: the incentive stock option spread (the Forms 3921, else amt.iso_exercise_spread); undefined while unstated. */
  isoExerciseSpread?: number;
  /** Forms 3921 are on file and the shares were sold in the year of exercise: line 2i is not handled. */
  isoSharesSoldInYear?: boolean;
}
