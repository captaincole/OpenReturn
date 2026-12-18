/*
 * Pure core arithmetic for the 2025 Federal Tax Computation Worksheet
 * (Form 1040 instructions p. 80; IRC § 1(j)(2), Rev. Proc. 2024-40 § 2.01) for
 * taxable income of $100,000 or more, computed in exact integer cents before
 * whole-dollar half-up rounding.
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.C.
 */

import { roundRatio } from "../money.js";
import type { FilingStatus } from "../values.js";

/*
 * 2025 Tax Computation Worksheet in exact cents for taxable income >= $100,000.
 * Each bracket computes `ratePercent * taxableIncome - subtractCents`.
 */
//@ pure
export function tcwCents2025(status: FilingStatus, taxableIncome: number): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    if (taxableIncome <= 206_700) return 22 * taxableIncome - 1_017_200;
    if (taxableIncome <= 394_600) return 24 * taxableIncome - 1_430_600;
    if (taxableIncome <= 501_050) return 32 * taxableIncome - 4_587_400;
    if (taxableIncome <= 751_600) return 35 * taxableIncome - 6_090_550;
    return 37 * taxableIncome - 7_593_750;
  }
  if (status === "head_of_household") {
    if (taxableIncome <= 103_350) return 22 * taxableIncome - 682_500;
    if (taxableIncome <= 197_300) return 24 * taxableIncome - 889_200;
    if (taxableIncome <= 250_500) return 32 * taxableIncome - 2_467_600;
    if (taxableIncome <= 626_350) return 35 * taxableIncome - 3_219_100;
    return 37 * taxableIncome - 4_471_800;
  }
  if (status === "married_filing_separately") {
    if (taxableIncome <= 103_350) return 22 * taxableIncome - 508_600;
    if (taxableIncome <= 197_300) return 24 * taxableIncome - 715_300;
    if (taxableIncome <= 250_525) return 32 * taxableIncome - 2_293_700;
    if (taxableIncome <= 375_800) return 35 * taxableIncome - 3_045_275;
    return 37 * taxableIncome - 3_796_875;
  }
  // single
  if (taxableIncome <= 103_350) return 22 * taxableIncome - 508_600;
  if (taxableIncome <= 197_300) return 24 * taxableIncome - 715_300;
  if (taxableIncome <= 250_525) return 32 * taxableIncome - 2_293_700;
  if (taxableIncome <= 626_350) return 35 * taxableIncome - 3_045_275;
  return 37 * taxableIncome - 4_297_975;
}

/* 2025 Tax Computation Worksheet rounded half up to whole dollars. */
//@ pure
export function tcwTax2025(status: FilingStatus, taxableIncome: number): number {
  return roundRatio(tcwCents2025(status, taxableIncome), 100);
}
