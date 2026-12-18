import { atLeast, roundRatio } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/*
 * Lines 7, 13 and 17: "Multiply line 6 [12, 16] by 0.9% (0.009) ... Enter the
 * result" (irs-8959-inst-2025::sec::line-7::b01, ::line-13::b01, ::line-17::b01).
 */
//@ skip
export const ADDITIONAL_MEDICARE_TAX_RATE = 0.009;

/*
 * irs-8959-inst-2025::sec::threshold-amounts-for-additional-medicare-tax::b01, for
 * lines 5, 9 and 15 and Who Must File. Only Part II adjusts them (line 11).
 */
//@ skip
export const ADDITIONAL_MEDICARE_THRESHOLDS: Record<string, number> = {
  single: 200000,
  married_filing_jointly: 250000,
  married_filing_separately: 125000,
  head_of_household: 200000,
  qualifying_surviving_spouse: 200000,
};

/* Who Must File: Medicare wages on any single Form W-2 (box 5) over this amount. */
//@ skip
export const SINGLE_W2_MEDICARE_WAGES_LIMIT = 200000;

/* Lines 5, 9 and 15: statutory Additional Medicare Tax threshold by filing status (not indexed). */
//@ pure
export function additionalMedicareThreshold(filingStatus: FilingStatus): number {
  if (filingStatus === "married_filing_jointly") return 250000;
  if (filingStatus === "married_filing_separately") return 125000;
  return 200000;
}

/* Lines 7, 13 and 17: 0.9% of the excess, rounded; a blank excess stays blank, 0 enters 0. */
//@ pure
export function additionalMedicareTax(excess: number | undefined): number | undefined {
  if (excess === undefined) return undefined;
  return roundRatio(9 * excess, 1000);
}

/*
 * Lines 6 and 16: the amount over the line 5 (15) threshold, not below 0. Blank
 * without a threshold; a blank threshold is not $0. Part III has no reduced
 * threshold: "There is no equivalent rule for RRTA compensation"
 * (irs-8959-inst-2025::sec::amounts-subject-to-additional::b02).
 */
//@ pure
export function excessMedicareWages(
  line4: number | undefined,
  line5: number | undefined,
): number | undefined {
  if (line5 === undefined) return undefined;
  const wages = line4 === undefined ? 0 : line4;
  return atLeast(0, wages - line5);
}

/* Line 11: threshold reduced (not below zero) by Medicare wages on line 10. */
//@ pure
export function reducedSeThreshold(threshold: number, wages: number): number {
  return atLeast(0, threshold - wages);
}

/* Line 12: self-employment income over the reduced threshold on line 11, not below zero. */
//@ pure
export function excessSeIncome(seIncome: number, reducedThreshold: number): number {
  return atLeast(0, seIncome - reducedThreshold);
}

/* Combined Part I (line 7) + Part II (line 13) Additional Medicare Tax (Form 8959 line 18 without RRTA). */
//@ pure
export function additionalMedicareTotal(
  filingStatus: FilingStatus,
  wages: number,
  seIncome: number,
): number {
  const threshold = additionalMedicareThreshold(filingStatus);
  const wageExcess = atLeast(0, wages - threshold);
  const wageTax = roundRatio(9 * wageExcess, 1000);
  const nonnegSe = atLeast(0, seIncome);
  const seThreshold = reducedSeThreshold(threshold, wages);
  const seExcess = excessSeIncome(nonnegSe, seThreshold);
  const seTax = roundRatio(9 * seExcess, 1000);
  return wageTax + seTax;
}
