/*
 * Form 8993 (Rev. December 2025), Part III: the foreign-derived ratio, FDII,
 * the GILTI inclusion, the taxable income limitation and the two deductions.
 * Whole dollars, nearest dollar (money.ts).
 */

import { atLeast, roundDollars, roundToPlaces, sum } from "../../money.js";

/*
 * Lines 28 and 29, 2025: "For tax years beginning on or after January 1, 2018,
 * and before January 1, 2026, section 250 generally allows a deduction equal to
 * the sum of 37.5% of the corporation's FDII plus 50% of its GILTI"
 * (irs-8993-inst-2025::sec::important-reminders::b01); "multiply the resulting
 * amount by 37.5% (0.375)" (::line-28::b01); "multiply that amount by 50%
 * (0.50)" (::line-29::b01). The 33.34% and 40% in the law library's section
 * 250(a)(1) are the amended text for tax years beginning after 2025.
 */
export const FDII_DEDUCTION_RATE_2025 = 0.375;
export const GILTI_DEDUCTION_RATE_2025 = 0.5;

/* Line 20: "The resulting ratio must not exceed 1" (irs-8993-inst-2025::sec::line-20::b01). */
export const FOREIGN_DERIVED_RATIO_CAP = 1;

/*
 * DECISION (2026-11-29, by the author, 8993-1): line 20 is printed as a decimal
 * rounded to 4 places, and line 21 multiplies line 8 by the printed ratio. The
 * line says only "divide line 19 by line 6" and "multiply line 8 by line 20"
 * (irs-8993-face-2025::sec::face-part-iii::b01), and its instruction gives no rounding
 * (irs-8993-inst-2025::sec::line-20::b01); the regulation states the ratio with
 * no rounding (cfr-26-2025::sec::s1.250(b)-1::c-13). The engine uses the same
 * 4 places and the printed value as Form 6252 line 19 (row A1), so one rule
 * applies to a ratio the form prints.
 */
export const FOREIGN_DERIVED_RATIO_PLACES = 4;

export interface Form8993PartIII {
  /* Blank when line 6 is zero or Part I is not filed: the ratio has no denominator. */
  line20?: number;
  line21: number;
  line22: number;
  line23: number;
  line24: number;
  /* Lines 25 to 27 are blank when line 24 is zero or less ("skip lines 25 through 27"). */
  line25?: number;
  line26?: number;
  line27?: number;
  line28: number;
  line29: number;
}

/* What Part III reads: lines 6, 8 and 19 of Parts I and II, and the stated amounts. */
export interface PartIIIInputs {
  /* Undefined when Part I is not filed (no DEI stated). */
  line6?: number;
  line8?: number;
  /* Undefined when Part II is not filed: no FDDEI. */
  line19?: number;
  giltiInclusion: number;
  taxableIncome: number;
  section78GrossUpOnGilti?: number;
}

/*
 * Line 20: line 19 over line 6, not more than 1, and not below 0: "If a domestic
 * corporation has no FDDEI for a taxable year, the corporation's foreign-derived
 * ratio is zero" (cfr-26-2025::sec::s1.250(b)-1::c-13).
 */
export function foreignDerivedRatio(line19: number | undefined, line6: number | undefined) {
  if (line6 === undefined || line6 <= 0) return undefined;
  const ratio = Math.min(FOREIGN_DERIVED_RATIO_CAP, atLeast(0, sum(line19) / line6));
  return roundToPlaces(ratio, FOREIGN_DERIVED_RATIO_PLACES);
}

/*
 * Line 21, "FDII (multiply line 8 by line 20)". When DEI or DII is zero, "Your
 * FDII deduction under section 250 is zero. Enter zero on lines 21 and 28"
 * (irs-8993-inst-2025::sec::line-6::b01, ::line-8::b01). With no Part I the
 * filer has no DEI, and line 21 is zero the same way.
 */
function fdii(line8: number | undefined, line20: number | undefined): number {
  if (line20 === undefined || line8 === undefined || line8 <= 0) return 0;
  return roundDollars(line8 * line20);
}

/*
 * Lines 25 to 27, the limitation (::line-25::b01, ::line-26-worksheet::b01,
 * ::line-27::b02). Line 26 is the Line 26 Worksheet: line E is line A (line 25)
 * times line D (line 21 divided by line 23), and only line E is rounded. Line 27
 * is line 25 less line 26 (the Line 27 Worksheet).
 */
function limitation(line21: number, line23: number, line24: number) {
  const line25 = atLeast(0, line23 - line24);
  if (line25 === 0) return { line25, line26: 0, line27: 0 };
  const line26 = roundDollars(line25 * (line21 / line23));
  return { line25, line26, line27: line25 - line26 };
}

/*
 * Part III (the form face; irs-8993-inst-2025::sec::line-20::b01 to ::line-29::b01).
 * Line 24 zero or less: "skip lines 25 through 27 and enter -0- on lines 28 and
 * 29" (the form face). Line 28 is line 21 less line 26, times 37.5%. Line 29 is
 * line 22 less line 27, plus the section 78 amount attributable to GILTI, times
 * 50%. The GILTI left after its reduction is "not below zero"
 * (cfr-26-2025::sec::s1.250(a)-1::b-2).
 */
export function form8993PartIII(inputs: PartIIIInputs): Form8993PartIII {
  const line20 = foreignDerivedRatio(inputs.line19, inputs.line6);
  const line21 = fdii(inputs.line8, line20);
  const line22 = roundDollars(inputs.giltiInclusion);
  const line23 = line21 + line22;
  const line24 = roundDollars(inputs.taxableIncome);
  const head = { line20, line21, line22, line23, line24 };
  if (line24 <= 0) return { ...head, line28: 0, line29: 0 };
  const { line25, line26, line27 } = limitation(line21, line23, line24);
  const section78 = sum(roundDollars(inputs.section78GrossUpOnGilti));
  const line28 = roundDollars(atLeast(0, line21 - line26) * FDII_DEDUCTION_RATE_2025);
  const line29 = roundDollars(
    (atLeast(0, line22 - line27) + section78) * GILTI_DEDUCTION_RATE_2025,
  );
  return { ...head, line25, line26, line27, line28, line29 };
}

/*
 * Line 20 as the box shows it: "0.5000". The digits come from the rounded ratio
 * (a whole number of ten-thousandths), so no float digit leaks into the box.
 */
const RATIO_SCALE = 10 ** FOREIGN_DERIVED_RATIO_PLACES;
export function printedRatio(ratio: number): string {
  const digits = String(roundToPlaces(ratio * RATIO_SCALE, 0)).padStart(
    FOREIGN_DERIVED_RATIO_PLACES + 1,
    "0",
  );
  const whole = digits.slice(0, digits.length - FOREIGN_DERIVED_RATIO_PLACES);
  return `${whole}.${digits.slice(digits.length - FOREIGN_DERIVED_RATIO_PLACES)}`;
}
