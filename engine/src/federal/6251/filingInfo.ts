import type { AmtWellGroup } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form1040FilingInfo } from "../1040/filingInfo.js";
import type { Form1116FilingInfo } from "../1116/filingInfo.js";
import type { Form4972FilingInfo } from "../4972/filingInfo.js";
import type { Form8814FilingInfo } from "../8814/filingInfo.js";
import type { ScheduleAFilingInfo } from "../schedule-a/filingInfo.js";

/*
 * The stated adjustments (facts/kinds/alternativeMinimumTax.ts,
 * AMT_ADJUSTMENT_KEYS), each as stated; undefined while unstated.
 */
export interface AmtStatedAdjustments {
  gstTaxOnIncomeDistributions?: number;
  taxRefundsOnLine8z?: number;
  depletion?: number;
  atnolCarryover?: number;
  atnolCarryoverOutsideLimit?: number;
  dispositionOfProperty?: number;
  postDepreciation1986?: number;
  passiveActivities?: number;
  lossLimitations?: number;
  circulationCosts?: number;
  longTermContracts?: number;
  miningCosts?: number;
  researchCosts?: number;
  pre1987InstallmentIncome?: number;
  oilGasWells?: AmtWellGroup;
  geothermalWells?: AmtWellGroup;
  independentProducer?: boolean;
  mortgageInterestNotQualified?: number;
  otherAdjustments?: number;
}

/*
 * The Schedule K-1 (Form 1041) box 12 items of every trust or estate K-1
 * (passThrough route form_6251):
 * - received: code A summed (line 2j); whether a code B to F amount is not 0
 *   (Part III's AMT worksheets differ); the codes G to I with an amount, whose
 *   line only the trust's statement names;
 * - waiting: a K-1 waits on an answer;
 * - unsupported: a K-1 stopped at a loss limit or holds an item with no route.
 */
export type TrustAmtItems =
  | { kind: "received"; codeA?: number; partIIIAmounts: boolean; statementCodes: string[] }
  | { kind: "waiting"; factKeys: string[] }
  | { kind: "unsupported"; reason: string };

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
  /** Lines 2b, 2d, 2f, 2k to 2t and 3: the stated adjustments. */
  amtAdjustments?: AmtStatedAdjustments;
  /** Line 2j and Part III: the trust and estate K-1 box 12 items; undefined with none. */
  trustAmtItems?: TrustAmtItems;
  /** Line 8: each category's AMT foreign tax credit carryover (amtForeignTaxCredit.ts); undefined while unstated. */
  amtForeignTaxCarryover?: { passive?: number; general?: number };
}
