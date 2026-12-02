import { atLeast, roundDollars } from "../../money.js";

/*
 * Lines 7, 13 and 17: "Multiply line 6 [12, 16] by 0.9% (0.009) ... Enter the
 * result" (irs-8959-inst-2025::sec::line-7::b01, ::line-13::b01, ::line-17::b01).
 */
export const ADDITIONAL_MEDICARE_TAX_RATE = 0.009;

/* Lines 7, 13 and 17: 0.9% of the excess, rounded; a blank excess stays blank, 0 enters 0. */
export const additionalMedicareTax = (excess: number | undefined): number | undefined =>
  typeof excess === "number" ? roundDollars(excess * ADDITIONAL_MEDICARE_TAX_RATE) : undefined;

/*
 * irs-8959-inst-2025::sec::threshold-amounts-for-additional-medicare-tax::b01, for
 * lines 5, 9 and 15 and Who Must File. Only Part II adjusts them (line 11).
 */
export const ADDITIONAL_MEDICARE_THRESHOLDS: Record<string, number> = {
  single: 200000,
  married_filing_jointly: 250000,
  married_filing_separately: 125000,
  head_of_household: 200000,
  qualifying_surviving_spouse: 200000,
};

/* Who Must File: Medicare wages on any single Form W-2 (box 5) over this amount. */
export const SINGLE_W2_MEDICARE_WAGES_LIMIT = 200000;

/*
 * Lines 6 and 16: the amount over the line 5 (15) threshold, not below 0. Blank
 * without a threshold; a blank threshold is not $0. Part III has no reduced
 * threshold: "There is no equivalent rule for RRTA compensation"
 * (irs-8959-inst-2025::sec::amounts-subject-to-additional::b02).
 */
export const excessMedicareWages = (
  line4: number | undefined,
  line5: number | undefined,
): number | undefined => (line5 === undefined ? undefined : atLeast(0, (line4 ?? 0) - line5));
