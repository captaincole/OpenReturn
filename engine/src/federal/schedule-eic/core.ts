/*
 * Pure core arithmetic for the Earned Income Credit (IRC § 32, Schedule EIC,
 * Form 1040 line 27a, Pub. 596 2025 EIC Table & Worksheet A) for tax year 2025.
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.D.EarnedIncome.
 */

import { atLeast, atMost, wholeQuotient } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* IRC § 32(i)(1), Rev. Proc. 2024-40 § 3.06(2): 2025 investment income limit. */
export const EIC_INVESTMENT_LIMIT_2025 = 11_950;

/* IRC § 32(b)(1) credit and phase-out percentages, in basis points (1/100 of 1%). */
export const EIC_CREDIT_BP_0 = 765;
export const EIC_CREDIT_BP_1 = 3_400;
export const EIC_CREDIT_BP_2 = 4_000;
export const EIC_CREDIT_BP_3 = 4_500;

export const EIC_PHASEOUT_BP_0 = 765;
export const EIC_PHASEOUT_BP_1 = 1_598;
export const EIC_PHASEOUT_BP_2 = 2_106;
export const EIC_PHASEOUT_BP_3 = 2_106;

/* Rev. Proc. 2024-40 § 3.06(1): earned income amount, phase-out threshold, max credit, completed phase-out. */
export const EIC_EIA_0 = 8_490;
export const EIC_EIA_1 = 12_730;
export const EIC_EIA_2 = 17_880;
export const EIC_EIA_3 = 17_880;

export const EIC_THRESHOLD_OTHER_0 = 10_620;
export const EIC_THRESHOLD_OTHER_CHILD = 23_350;
export const EIC_THRESHOLD_JOINT_0 = 17_730;
export const EIC_THRESHOLD_JOINT_CHILD = 30_470;

export const EIC_MAX_CREDIT_0 = 649;
export const EIC_MAX_CREDIT_1 = 4_328;
export const EIC_MAX_CREDIT_2 = 7_152;
export const EIC_MAX_CREDIT_3 = 8_046;

export const EIC_COMPLETED_OTHER_0 = 19_104;
export const EIC_COMPLETED_OTHER_1 = 50_434;
export const EIC_COMPLETED_OTHER_2 = 57_310;
export const EIC_COMPLETED_OTHER_3 = 61_555;

export const EIC_COMPLETED_JOINT_0 = 26_214;
export const EIC_COMPLETED_JOINT_1 = 57_554;
export const EIC_COMPLETED_JOINT_2 = 64_430;
export const EIC_COMPLETED_JOINT_3 = 68_675;

/* IRC § 32(b)(1) credit percentage in basis points, by qualifying children (0, 1, 2, 3+). */
//@ pure
export function eicCreditRateBp(children: number): number {
  if (children <= 0) return EIC_CREDIT_BP_0;
  if (children === 1) return EIC_CREDIT_BP_1;
  if (children === 2) return EIC_CREDIT_BP_2;
  return EIC_CREDIT_BP_3;
}

/* IRC § 32(b)(1) phase-out percentage in basis points, by qualifying children (0, 1, 2, 3+). */
//@ pure
export function eicPhaseoutRateBp(children: number): number {
  if (children <= 0) return EIC_PHASEOUT_BP_0;
  if (children === 1) return EIC_PHASEOUT_BP_1;
  if (children === 2) return EIC_PHASEOUT_BP_2;
  return EIC_PHASEOUT_BP_3;
}

/* Rev. Proc. 2024-40 § 3.06(1) earned income amount, by qualifying children (0, 1, 2, 3+). */
//@ pure
export function eicEarnedIncomeAmount2025(children: number): number {
  if (children <= 0) return EIC_EIA_0;
  if (children === 1) return EIC_EIA_1;
  if (children === 2) return EIC_EIA_2;
  return EIC_EIA_3;
}

/* Rev. Proc. 2024-40 § 3.06(1) / Worksheet A line 4 phase-out threshold (0 vs 1+ children). */
//@ pure
export function eicPhaseoutThreshold2025(children: number, joint: boolean): number {
  if (children <= 0) return joint ? EIC_THRESHOLD_JOINT_0 : EIC_THRESHOLD_OTHER_0;
  return joint ? EIC_THRESHOLD_JOINT_CHILD : EIC_THRESHOLD_OTHER_CHILD;
}

/* Rev. Proc. 2024-40 § 3.06(1) published maximum credit, by qualifying children (0, 1, 2, 3+). */
//@ pure
export function eicMaxCredit2025(children: number): number {
  if (children <= 0) return EIC_MAX_CREDIT_0;
  if (children === 1) return EIC_MAX_CREDIT_1;
  if (children === 2) return EIC_MAX_CREDIT_2;
  return EIC_MAX_CREDIT_3;
}

/* Rev. Proc. 2024-40 § 3.06(1) / Step 1 & Step 5 completed phase-out income limit. */
//@ pure
export function eicCompletedPhaseout2025(children: number, joint: boolean): number {
  if (children <= 0) return joint ? EIC_COMPLETED_JOINT_0 : EIC_COMPLETED_OTHER_0;
  if (children === 1) return joint ? EIC_COMPLETED_JOINT_1 : EIC_COMPLETED_OTHER_1;
  if (children === 2) return joint ? EIC_COMPLETED_JOINT_2 : EIC_COMPLETED_OTHER_2;
  return joint ? EIC_COMPLETED_JOINT_3 : EIC_COMPLETED_OTHER_3;
}

/*
 * Pub. 596 (2025) EIC Table (§ 32(f)) exact closed-form rule: zero at or above
 * the completed phase-out (or non-positive); otherwise midpoint of the $50 band
 * `[a, min(a + 50, completed))`, rounded half-up, or the published maximum credit
 * when the earned income amount or phase-out threshold lies strictly inside the band.
 * Verified against all 1,374 rows × 8 columns of `eic-table-2025.json`.
 */
//@ pure
export function eicTableFormula2025(children: number, joint: boolean, amount: number): number {
  const completed = eicCompletedPhaseout2025(children, joint);
  if (amount <= 0 || amount >= completed) return 0;
  const bandLow = wholeQuotient(amount, 50) * 50;
  const bandHigh = atMost(bandLow + 50, completed);
  const eia = eicEarnedIncomeAmount2025(children);
  const threshold = eicPhaseoutThreshold2025(children, joint);
  const maxCredit = eicMaxCredit2025(children);
  if ((bandLow < eia && eia < bandHigh) || (bandLow < threshold && threshold < bandHigh)) {
    return maxCredit;
  }
  const twiceMidpoint = bandLow + bandHigh;
  const creditBp = eicCreditRateBp(children);
  const phaseoutBp = eicPhaseoutRateBp(children);
  const scaled = atLeast(
    0,
    atMost(
      creditBp * twiceMidpoint,
      20_000 * maxCredit - phaseoutBp * atLeast(0, twiceMidpoint - 2 * threshold),
    ),
  );
  return wholeQuotient(scaled + 10_000, 20_000);
}

/* EIC Worksheet A lines 1–6 (Worksheet B lines 6–11). */
//@ pure
export function eicWorksheetFormula2025(
  children: number,
  joint: boolean,
  earnedIncome: number,
  agi: number,
): number {
  const line2 = eicTableFormula2025(children, joint, earnedIncome);
  if (line2 === 0 || agi === earnedIncome) return line2;
  if (agi < eicPhaseoutThreshold2025(children, joint)) return line2;
  return atMost(line2, eicTableFormula2025(children, joint, agi));
}

/* IRC § 32(c)(1)(A)(ii)(II): age 25–64 requirement for filers without a qualifying child. */
//@ pure
export function eicAgeEligibleNoChild(age: number): boolean {
  return age >= 25 && age < 65;
}

/* IRC § 32(c)(1), (d)(1) baseline eligibility (excluding MFS separated-spouse exception). */
//@ pure
export function eicEligibleCore(
  status: FilingStatus,
  claimableAsDependent: boolean,
  children: number,
  headAge: number,
  hasSpouse: boolean,
  spouseAge: number,
): boolean {
  if (status === "married_filing_separately" || claimableAsDependent) return false;
  if (children > 0) return true;
  if (eicAgeEligibleNoChild(headAge)) return true;
  if (hasSpouse && eicAgeEligibleNoChild(spouseAge)) return true;
  return false;
}

/* IRC § 32 full 2025 EIC calculation (eligibility + § 32(i) investment limit + Worksheet A). */
//@ pure
export function eic2025Core(
  status: FilingStatus,
  claimableAsDependent: boolean,
  children: number,
  headAge: number,
  hasSpouse: boolean,
  spouseAge: number,
  disqualifiedIncome: number,
  earnedIncome: number,
  agi: number,
): number {
  if (!eicEligibleCore(status, claimableAsDependent, children, headAge, hasSpouse, spouseAge)) {
    return 0;
  }
  if (disqualifiedIncome > EIC_INVESTMENT_LIMIT_2025) return 0;
  if (status === "married_filing_jointly") {
    return eicWorksheetFormula2025(children, true, earnedIncome, agi);
  }
  return eicWorksheetFormula2025(children, false, earnedIncome, agi);
}
