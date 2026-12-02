/*
 * Schedule P (540): the arithmetic of the lines this file names, as pure
 * functions with the 2025 amounts. Each rule cites its block.
 */

import { atLeast, roundDollars } from "../../../money.js";
import type { FilingStatus } from "../../../values.js";

/*
 * Part II line 22, Exemption Worksheet
 * (ca-540-sched-p-inst-2025::sec::exemption-worksheet::b01): `amount` is
 * worksheet line 1, `phaseOutStart` line 3 (25% of AMTI above it reduces the
 * exemption), and at `zeroAt` or more "your exemption amount is zero".
 */
interface ExemptionRow {
  amount: number;
  phaseOutStart: number;
  zeroAt: number;
}
const EXEMPTION = {
  single: { amount: 92749, phaseOutStart: 347808, zeroAt: 718804 },
  head_of_household: { amount: 92749, phaseOutStart: 347808, zeroAt: 718804 },
  married_filing_jointly: { amount: 123667, phaseOutStart: 463745, zeroAt: 958413 },
  qualifying_surviving_spouse: { amount: 123667, phaseOutStart: 463745, zeroAt: 958413 },
  married_filing_separately: { amount: 61830, phaseOutStart: 231868, zeroAt: 479188 },
} as const satisfies Record<FilingStatus, ExemptionRow>;
const EXEMPTION_PHASE_OUT_RATE = 0.25;

/* Exemption Worksheet lines 1 to 6 for an AMTI (line 22, bindings.ts). */
export function exemptionAt(amti: number, status: FilingStatus): number {
  const { amount, phaseOutStart, zeroAt } = EXEMPTION[status];
  if (amti >= zeroAt) return 0;
  if (amti <= phaseOutStart) return amount;
  const reduction = roundDollars((amti - phaseOutStart) * EXEMPTION_PHASE_OUT_RATE);
  return atLeast(0, amount - reduction);
}

/* Part II line 24: "Multiply line 23 by 7.0% (.07)" (the form). */
export const TENTATIVE_MINIMUM_TAX_RATE = 0.07;

/*
 * Line 17: "You are a qualified taxpayer if you ... Have aggregate gross
 * receipts (less returns and allowances) during the taxable year of less than
 * $1,000,000" (ca-540-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b01).
 */
export const QUALIFIED_TAXPAYER_RECEIPTS_LIMIT = 1_000_000;

/*
 * Line 17 for a taxpayer with a trade or business: "enter your taxable trade
 * or business income on line 17. If zero or less, enter -0-"
 * (ca-540-sched-p-inst-2025::sec::line-17-amti-exclusion::b01). Not a
 * qualified taxpayer (receipts of $1,000,000 or more): no exclusion.
 */
export function amtiExclusion(
  aggregateGrossReceipts: number,
  businessTaxableIncome: number,
): number | undefined {
  if (aggregateGrossReceipts >= QUALIFIED_TAXPAYER_RECEIPTS_LIMIT) return undefined;
  return atLeast(0, businessTaxableIncome);
}

/* Line 20, Step 3: "the lesser of the NOL carryover from Step 2 or 90% of the amount on line 19". */
export const AMT_NOL_LINE_19_SHARE = 0.9;

/*
 * Line 20 (ca-540-sched-p-inst-2025::sec::step-3-amt-nol-deduction-for-the-current-year::b01).
 * A line 19 of zero or less leaves no room for the deduction: 0.
 */
export function amtNolDeduction(carryover: number, line19: number): number {
  const room = roundDollars(atLeast(0, line19) * AMT_NOL_LINE_19_SHARE);
  return Math.min(atLeast(0, carryover), room);
}

/*
 * Exemption Worksheet line 7: "Minimum exemption amount for certain children
 * under age 24 $9,750" (ca-540-sched-p-inst-2025::sec::exemption-worksheet::b01).
 */
export const CHILD_MINIMUM_EXEMPTION = 9_750;

/*
 * Exemption Worksheet lines 8 to 10: line 6 (the exemption after the phase-out)
 * or earned income plus $9,750, the smaller
 * (ca-540-sched-p-inst-2025::sec::exemption-worksheet::b01, ::b02).
 */
export function childExemption(line6: number, earnedIncome: number): number {
  return Math.min(line6, atLeast(0, earnedIncome) + CHILD_MINIMUM_EXEMPTION);
}

/*
 * Credit for joint custody head of household (code 170), worksheet lines 2
 * and 3: "Credit percentage – 30%" and "Enter the result or $610, whichever is
 * less" (ca-540-inst-2025::sec::credit-for-joint-custody-head-of-household-code-170::b02).
 * The credit for dependent parent (code 173) uses the same worksheet
 * (ca-540-inst-2025::sec::credit-for-dependent-parent-code-173::b01).
 */
export const HOUSEHOLD_CREDIT_RATE = 0.3;
export const HOUSEHOLD_CREDIT_CAP = 610;

/* Worksheet line 1 is Form 540 line 35, "using whole dollars only". */
export function jointCustodyCredit(form540Line35: number): number {
  return Math.min(
    roundDollars(atLeast(0, form540Line35) * HOUSEHOLD_CREDIT_RATE),
    HOUSEHOLD_CREDIT_CAP,
  );
}

/*
 * Credit for senior head of household (code 163): "Did not have AGI over
 * $98,652"; worksheet "Credit percentage – 2%" and "Enter the result or
 * $1,860, whichever is less"
 * (ca-540-inst-2025::sec::credit-for-senior-head-of-household-code-163::b01).
 */
export const SENIOR_HOUSEHOLD_AGI_LIMIT = 98_652;
export const SENIOR_HOUSEHOLD_CREDIT_RATE = 0.02;
export const SENIOR_HOUSEHOLD_CREDIT_CAP = 1_860;

/* Worksheet line 1 is Form 540 line 19; above the AGI limit there is no credit. */
export function seniorHouseholdCredit(form540Line19: number, agi: number): number {
  if (agi > SENIOR_HOUSEHOLD_AGI_LIMIT) return 0;
  const credit = roundDollars(atLeast(0, form540Line19) * SENIOR_HOUSEHOLD_CREDIT_RATE);
  return Math.min(credit, SENIOR_HOUSEHOLD_CREDIT_CAP);
}
