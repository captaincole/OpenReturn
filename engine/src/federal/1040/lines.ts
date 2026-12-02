/*
 * Pure arithmetic for the Form 1040 lines finished last: the exclusions on
 * lines 4b and 5b, the Standard Deduction Worksheet for Dependents, and the
 * split of an overpayment among lines 35a and 36. Block ids are in
 * irs-1040-inst-2025::sec:: unless named.
 */

import { atLeast } from "../../money.js";
import type { FilingStatus } from "../../values.js";
import type { PerPerson } from "./filingInfo.js";

const smaller = (first: number, second: number) => (first < second ? first : second);

/* "Generally, your total QCDs for the year can’t be more than $108,000 ... If you file a joint return, the same rules apply to your spouse" (attach-form-s-1099-r-to::b03). */
export const QCD_LIMIT_PER_PERSON = 108_000;
/* "You can exclude from income the smaller of the amount of the premiums paid or $3,000" (insurance-premiums-for-retired::b01). */
export const PSO_LIMIT_PER_PERSON = 3_000;

/* Each person's amount capped at the limit; the spouse's counts on a joint return only. */
export function cappedPerPerson(amounts: PerPerson, limit: number, joint: boolean): number {
  const own = smaller(atLeast(0, amounts.taxpayer ?? 0), limit);
  const spouse = joint ? smaller(atLeast(0, amounts.spouse ?? 0), limit) : 0;
  return own + spouse;
}

/*
 * An exclusion taken off a taxable amount: "The amount of the QCD is limited to
 * the amount that would otherwise be included in your income" (::b03); "You can
 * make this election only for amounts that would otherwise be included in your
 * income" (insurance-premiums-for-retired::b01). Returns the part excluded.
 */
export function excludedPart(taxable: number, exclusion: number): number {
  return smaller(atLeast(0, taxable), atLeast(0, exclusion));
}

/* Standard Deduction Worksheet for Dependents (line-16::b03, ::b04). */
export const DEPENDENT_EARNED_INCOME_TEST = 900;
export const DEPENDENT_EARNED_INCOME_ADDITION = 450;
export const DEPENDENT_MINIMUM = 1_350;
/* Line 4b: "multiply the number on line 1 by $1,600 ($2,000 if single or head of household)". */
export const DEPENDENT_EXTRA_PER_BOX = 1_600;
export const DEPENDENT_EXTRA_PER_BOX_UNMARRIED = 2_000;

export interface DependentWorksheetInputs {
  earnedIncome: number;
  /* Line 3: the amount for the filing status. */
  base: number;
  status: FilingStatus;
  /* Line 1: the boxes checked on line 12d. */
  boxes: number;
}

/*
 * Line 2: "Is your earned income more than $900? Yes. Add $450 to your earned
 * income ... No. Enter $1,350." Line 4a: the smaller of lines 2 and 3. Line
 * 4b: the boxes times $1,600 ($2,000 single or head of household). Line 4c:
 * 4a plus 4b, the amount for line 12e.
 */
export function dependentStandardDeduction(inputs: DependentWorksheetInputs): number {
  const line2 =
    inputs.earnedIncome > DEPENDENT_EARNED_INCOME_TEST
      ? inputs.earnedIncome + DEPENDENT_EARNED_INCOME_ADDITION
      : DEPENDENT_MINIMUM;
  const line4a = smaller(line2, inputs.base);
  const unmarried = inputs.status === "single" || inputs.status === "head_of_household";
  const perBox = unmarried ? DEPENDENT_EXTRA_PER_BOX_UNMARRIED : DEPENDENT_EXTRA_PER_BOX;
  const line4b = inputs.boxes * perBox;
  return line4a + line4b;
}

export interface OverpaymentSplit {
  line35a: number;
  line36: number;
}

/*
 * Lines 35a and 36 share the overpayment on line 34 less the line 38 penalty:
 * "if you have an overpayment on line 34, subtract the penalty from the amount
 * you would otherwise enter on line 35a or line 36. Lines 35a, 36, and 38 must
 * equal line 34. If the penalty is more than the overpayment on line 34, enter
 * -0- on lines 35a and 36" (figuring-the-penalty::b01). Line 36 is the stated
 * amount, capped at what is left after the penalty; line 35a takes the rest.
 *
 * DECISION (2026-12-02, by the author, 1040-1): the penalty block says
 * "subtract the penalty from the amount you would otherwise enter on line 35a
 * or line 36" (figuring-the-penalty::b01); line 36's own text says "Enter on
 * line 36 the amount, if any, of the overpayment on line 34 you want applied
 * to your 2026 estimated tax" (line-36::b01). The engine takes the penalty off
 * line 35a first and keeps the stated line 36: line 36 is the taxpayer's
 * election, which "can’t be changed later", so the engine changes it only when
 * the overpayment left after the penalty is smaller.
 */
export function splitOverpayment(
  line34: number,
  penalty: number,
  applied: number,
): OverpaymentSplit {
  const available = atLeast(0, line34 - penalty);
  const line36 = smaller(atLeast(0, applied), available);
  return { line35a: available - line36, line36 };
}
