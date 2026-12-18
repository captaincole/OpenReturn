/*
 * Pure core arithmetic for Form 6251 (Alternative Minimum Tax — Individuals,
 * IRC §§ 55–59, Rev. Proc. 2024-40 § 2.11): 2025 exemption and phase-out
 * (line 5), MFS line 4 add-back, 26%/28% rate step (lines 7, 18, 39), and
 * Part III maximum capital gains rate bands (lines 12–40, without
 * unrecaptured § 1250 gain).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.C.
 */

import { atLeast, atMost, roundRatio } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* Line 4 MFS add-back (IRC § 55(d)(2) last sentence): 25% over $900,350, capped at $68,500. */
export const MFS_ADD_ON_START = 900_350;
export const MFS_ADD_ON_MAX = 68_500;

/* Line 5 base exemption amount (IRC § 55(d)(1), Rev. Proc. 2024-40 § 2.11). */
//@ pure
export function amtExemptionBase(status: FilingStatus): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    return 137_000;
  }
  if (status === "married_filing_separately") return 68_500;
  return 88_100;
}

/* Line 5 phase-out threshold (IRC § 55(d)(2), Rev. Proc. 2024-40 § 2.11). */
//@ pure
export function amtPhaseOutStart(status: FilingStatus): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    return 1_252_700;
  }
  return 626_350;
}

/* Lines 7, 18, 39 rate step (IRC § 55(b)(1)(A)/(C), Rev. Proc. 2024-40 § 2.11). */
//@ pure
export function amtRateBreak(status: FilingStatus): number {
  if (status === "married_filing_separately") return 119_550;
  return 239_100;
}

/* 2% × amtRateBreak: shortcut subtraction above the 26% threshold. */
//@ pure
export function amtHighRateSubtraction(status: FilingStatus): number {
  if (status === "married_filing_separately") return 2_391;
  return 4_782;
}

/* Line 4 MFS add-back: 25% of excess over $900,350, at most $68,500, rounded half up. */
//@ pure
export function withMfsAddOn(combined: number, status: FilingStatus): number {
  if (status !== "married_filing_separately" || combined <= MFS_ADD_ON_START) return combined;
  const addOn = roundRatio(combined - MFS_ADD_ON_START, 4);
  return combined + atMost(MFS_ADD_ON_MAX, addOn);
}

/* Exemption Worksheet—Line 5: base exemption less 25% of line 4 over threshold, floored at 0. */
//@ pure
export function exemptionAmount(line4: number, status: FilingStatus): number {
  const base = amtExemptionBase(status);
  const start = amtPhaseOutStart(status);
  if (line4 <= start) return base;
  const reduction = roundRatio(line4 - start, 4);
  return atLeast(0, base - reduction);
}

/* Line 6: taxable excess (AMTI after MFS add-back minus exemption, floored at 0). */
//@ pure
export function amtTaxableExcess(combined: number, status: FilingStatus): number {
  const line4 = withMfsAddOn(combined, status);
  return atLeast(0, line4 - exemptionAmount(line4, status));
}

/* Lines 7, 18, 39: 26% up to the break, else 28% less the subtraction, rounded half up. */
//@ pure
export function amtTaxAtRates(amount: number, status: FilingStatus): number {
  if (amount <= amtRateBreak(status)) {
    return roundRatio(26 * amount, 100);
  }
  const subtraction = amtHighRateSubtraction(status);
  return roundRatio(28 * amount - 100 * subtraction, 100);
}

/* Tentative minimum tax without capital gains (lines 4–7). */
//@ pure
export function ordinaryTentativeMinimumTax(combined: number, status: FilingStatus): number {
  return amtTaxAtRates(amtTaxableExcess(combined, status), status);
}

/* Form 6251 Part III line 19: 2025 0% capital-gain ceiling (IRC § 1(j)(5)(B)(i)). */
//@ pure
export function amtZeroCeiling2025(status: FilingStatus): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    return 96_700;
  }
  if (status === "head_of_household") return 64_750;
  return 48_350;
}

/* Form 6251 Part III line 25: 2025 15% capital-gain ceiling (IRC § 1(j)(5)(B)(ii)). */
//@ pure
export function amtFifteenCeiling2025(status: FilingStatus): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    return 600_050;
  }
  if (status === "head_of_household") return 566_700;
  if (status === "married_filing_separately") return 300_000;
  return 533_400;
}

/* Part III line 17: taxable excess reduced by preferential gain (taxed at 26%/28%). */
//@ pure
export function amtPartIIILine17(line12: number, line15: number): number {
  return line12 - atMost(line15, line12);
}

/* Part III line 23: preferential gain taxed at 0% under AMT. */
//@ pure
export function amtPartIIILine23(
  status: FilingStatus,
  line12: number,
  line13: number,
  line20: number,
): number {
  const line21 = atLeast(0, amtZeroCeiling2025(status) - line20);
  const line22 = atMost(line13, line12);
  return atMost(line22, line21);
}

/* Part III line 30: preferential gain taxed at 15% under AMT. */
//@ pure
export function amtPartIIILine30(
  status: FilingStatus,
  line12: number,
  line13: number,
  line20: number,
  line27: number,
): number {
  const line21 = atLeast(0, amtZeroCeiling2025(status) - line20);
  const line22 = atMost(line13, line12);
  const line23 = atMost(line22, line21);
  const line24 = line22 - line23;
  const line28 = line21 + line27;
  const line29 = atLeast(0, amtFifteenCeiling2025(status) - line28);
  return atMost(line29, line24);
}

/* Part III line 31: 15% tax on line 30, rounded half up to whole dollars. */
//@ pure
export function amtPartIIILine31(line30: number): number {
  return roundRatio(15 * line30, 100);
}

/* Part III line 33: remaining preferential gain taxed at 20% under AMT. */
//@ pure
export function amtPartIIILine33(
  status: FilingStatus,
  line12: number,
  line13: number,
  line20: number,
  line27: number,
): number {
  const line22 = atMost(line13, line12);
  const line23 = amtPartIIILine23(status, line12, line13, line20);
  const line30 = amtPartIIILine30(status, line12, line13, line20, line27);
  return line22 - (line23 + line30);
}

/* Part III line 34: 20% tax on line 33, rounded half up to whole dollars. */
//@ pure
export function amtPartIIILine34(line33: number): number {
  return roundRatio(20 * line33, 100);
}

/* Part III line 37: 25% tax on unrecaptured § 1250 gain (line 36), rounded half up. */
//@ pure
export function amtPartIIILine37(line36: number): number {
  return roundRatio(25 * line36, 100);
}

/* Part III line 40 (no unrecaptured § 1250 gain, QDCG line 5 on lines 20 and 27). */
//@ pure
export function amtPartIIITaxNo1250(
  status: FilingStatus,
  line12: number,
  ti: number,
  gain: number,
): number {
  const line20 = atLeast(0, ti - gain);
  const line17 = amtPartIIILine17(line12, gain);
  const line18 = amtTaxAtRates(line17, status);
  const line30 = amtPartIIILine30(status, line12, gain, line20, line20);
  const line31 = amtPartIIILine31(line30);
  const line33 = amtPartIIILine33(status, line12, gain, line20, line20);
  const line34 = amtPartIIILine34(line33);
  const line38 = line18 + line31 + line34;
  const line39 = amtTaxAtRates(line12, status);
  return atMost(line39, line38);
}
