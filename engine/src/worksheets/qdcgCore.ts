/*
 * Pure core arithmetic for the 2025 Qualified Dividends and Capital Gain Tax
 * Worksheet—Line 16 (Form 1040 instructions p. 38; IRC § 1(h), § 1(j)(5),
 * Rev. Proc. 2024-40 § 2.03).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.C.
 */

import { atLeast, atMost, roundRatio } from "../money.js";
import type { FilingStatus } from "../values.js";

/* IRC § 1(j)(5)(B)(i), 2025 (Rev. Proc. 2024-40 § 2.03): QDCG line 6 ceiling for 0% rate. */
//@ pure
export function zeroRateCeiling2025(status: FilingStatus): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    return 96_700;
  }
  if (status === "head_of_household") return 64_750;
  return 48_350;
}

/* IRC § 1(j)(5)(B)(ii), 2025 (Rev. Proc. 2024-40 § 2.03): QDCG line 13 ceiling for 15% rate. */
//@ pure
export function fifteenRateCeiling2025(status: FilingStatus): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    return 600_050;
  }
  if (status === "head_of_household") return 566_700;
  if (status === "married_filing_separately") return 300_000;
  return 533_400;
}

/* QDCG line 5: ordinary taxable income (line 1 minus line 4, floored at 0). */
//@ pure
export function qdcgLine5(line1: number, line4: number): number {
  return atLeast(0, line1 - line4);
}

/* QDCG line 9: amount of preferential income taxed at 0%. */
//@ pure
export function qdcgLine9(status: FilingStatus, line1: number, line4: number): number {
  const line5 = qdcgLine5(line1, line4);
  const line6 = zeroRateCeiling2025(status);
  const line7 = atMost(line6, line1);
  const line8 = atMost(line7, line5);
  return line7 - line8;
}

/* QDCG line 17: amount of preferential income taxed at 15%. */
//@ pure
export function qdcgLine17(status: FilingStatus, line1: number, line4: number): number {
  const line5 = qdcgLine5(line1, line4);
  const line9 = qdcgLine9(status, line1, line4);
  const line10 = atMost(line4, line1);
  const line12 = line10 - line9;
  const line13 = fifteenRateCeiling2025(status);
  const line14 = atMost(line13, line1);
  const line15 = line5 + line9;
  const line16 = atLeast(0, line14 - line15);
  return atMost(line16, line12);
}

/* QDCG line 18: 15% tax on line 17, rounded half up to whole dollars. */
//@ pure
export function qdcgLine18(line17: number): number {
  return roundRatio(15 * line17, 100);
}

/* QDCG line 20: amount of preferential income taxed at 20%. */
//@ pure
export function qdcgLine20(status: FilingStatus, line1: number, line4: number): number {
  const line9 = qdcgLine9(status, line1, line4);
  const line10 = atMost(line4, line1);
  const line17 = qdcgLine17(status, line1, line4);
  return atLeast(0, line10 - (line9 + line17));
}

/* QDCG line 21: 20% tax on line 20, rounded half up to whole dollars. */
//@ pure
export function qdcgLine21(line20: number): number {
  return roundRatio(20 * line20, 100);
}

/* QDCG line 25: smaller of preferential total (lines 18 + 21 + 22) and ordinary tax on line 1 (line 24). */
//@ pure
export function qdcgLine25(
  status: FilingStatus,
  line1: number,
  line4: number,
  line22: number,
  line24: number,
): number {
  const line18 = qdcgLine18(qdcgLine17(status, line1, line4));
  const line21 = qdcgLine21(qdcgLine20(status, line1, line4));
  const line23 = line18 + line21 + line22;
  return atMost(line24, line23);
}
