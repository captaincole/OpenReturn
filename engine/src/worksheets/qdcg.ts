/*
 * 1040 instructions (2025) p. 38, QDCG Tax Worksheet—Line 16. Breakdown lines match the worksheet 1:1.
 *
 * MANUAL EDIT: a Form 4952 line 4g election routes the filer to the Schedule D Tax Worksheet
 * (Schedule D instructions p. 15–16). With Schedule D lines 18 and 19 at zero, that worksheet is
 * this one with the elected amount taken out of the preferential total (its lines 3–13), so the
 * election is modeled here as a reduction of line 4.
 */

import { lookupPreferentialBrackets } from "../data/preferentialBrackets.js";
import { lookupRateSchedule, tcwTax2025 } from "../data/rateSchedule.js";
import { lookupTax } from "../data/taxTable.js";
import { atLeast, roundDollars } from "../money.js";
import type { FilingStatus } from "../values.js";
import {
  fifteenRateCeiling2025,
  qdcgLine18,
  qdcgLine21,
  qdcgLine5,
  zeroRateCeiling2025,
} from "./qdcgCore.js";

export interface QdcgInputs {
  /** Line 1: 1040 line 15. */
  taxableIncome: number;
  /** Line 2: 1040 line 3a. */
  qualifiedDividends: number;
  /** Line 3: the caller picks the smaller of Schedule D lines 15/16 (loss = 0), or 1040 line 7a without Schedule D. */
  netLongTermGain: number;
  /** Form 4952 line 4g: qualified dividends and net capital gain elected as investment income. Taxed at ordinary rates. */
  form4952Line4g?: number;
  /** Unused: with Form 2555, foreignEarnedIncomeTax.ts passes its line 3 as taxableIncome. */
  filingForm2555?: boolean;
  filingStatus: FilingStatus;
  taxYear: number;
}

export interface QdcgBreakdown {
  line1: number;
  /** Schedule D Tax Worksheet line 3: the Form 4952 line 4g election, subtracted on line 4. */
  form4952Line4g: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
  line7: number;
  line8: number;
  line9: number;
  line10: number;
  line11: number;
  line12: number;
  line13: number;
  line14: number;
  line15: number;
  line16: number;
  line17: number;
  line18: number;
  line19: number;
  line20: number;
  line21: number;
  line22: number;
  line23: number;
  line24: number;
  line25: number;
}

export interface QdcgResult {
  tax: number;
  /** Line 24: tax without the preferential rates. */
  ordinaryAlternativeTax: number;
  breakdown: QdcgBreakdown;
}

/* The Tax Table under $100,000, else the Tax Computation Worksheet (the Schedule D Tax Worksheet reads it too). */
export function taxByAmount(amount: number, filingStatus: FilingStatus, taxYear: number): number {
  if (amount < 0) return 0;
  if (amount < 100000) {
    const lookup = lookupTax(`federal-${taxYear}`, amount, filingStatus);
    if (!lookup.ok) {
      throw new Error(
        `QDCG worksheet: tax-table lookup for ${amount} (${filingStatus}, ${taxYear}) failed: ${lookup.message}`,
      );
    }
    return lookup.tax;
  }
  if (taxYear === 2025) return tcwTax2025(filingStatus, amount);
  return roundDollars(lookupRateSchedule(taxYear, filingStatus, amount));
}

/** Throws on negative inputs or a failed tax lookup: both are binding-layer bugs. */
// eslint-disable-next-line max-lines-per-function -- line-by-line transcription of the IRS QDCG worksheet; splitting it would break the 1:1 audit against the published form
export function computeQdcg(inputs: QdcgInputs): QdcgResult {
  if (inputs.taxableIncome < 0) {
    throw new Error(`QDCG worksheet: taxableIncome must be ≥ 0 (got ${inputs.taxableIncome}).`);
  }
  if (inputs.qualifiedDividends < 0 || inputs.netLongTermGain < 0) {
    throw new Error(
      `QDCG worksheet: preferential inputs must be ≥ 0 (got qd=${inputs.qualifiedDividends}, ltcg=${inputs.netLongTermGain}).`,
    );
  }
  const elected = inputs.form4952Line4g ?? 0;
  if (elected < 0) {
    throw new Error(`QDCG worksheet: form4952Line4g must be ≥ 0 (got ${elected}).`);
  }
  // With Form 2555 the Foreign Earned Income Tax Worksheet calls this worksheet with its own line 3.
  void inputs.filingForm2555;

  const { filingStatus, taxYear } = inputs;
  const brackets = lookupPreferentialBrackets(taxYear, filingStatus);

  // Lines 1–3 are already whole dollars; roundDollars only guards against cents.
  const line1 = roundDollars(inputs.taxableIncome);
  const line2 = roundDollars(inputs.qualifiedDividends);
  const line3 = roundDollars(inputs.netLongTermGain);
  // Schedule D Tax Worksheet lines 3–13: the elected amount leaves the preferential total.
  const form4952Line4g = roundDollars(elected);
  const line4 = atLeast(0, line2 + line3 - form4952Line4g);
  const line5 = qdcgLine5(line1, line4);

  const line6 = taxYear === 2025 ? zeroRateCeiling2025(filingStatus) : brackets.zeroRateCeiling;
  const line7 = Math.min(line1, line6);
  const line8 = Math.min(line5, line7);
  const line9 = line7 - line8;

  const line10 = Math.min(line1, line4);
  const line11 = line9;
  const line12 = line10 - line11;
  const line13 =
    taxYear === 2025 ? fifteenRateCeiling2025(filingStatus) : brackets.fifteenRateCeiling;
  const line14 = Math.min(line1, line13);
  const line15 = line5 + line9;
  const line16 = atLeast(0, line14 - line15);
  const line17 = Math.min(line12, line16);
  const line18 = qdcgLine18(line17);

  const line19 = line9 + line17;
  const line20 = atLeast(0, line10 - line19);
  const line21 = qdcgLine21(line20);

  const line22 = taxByAmount(line5, filingStatus, taxYear);
  const line23 = line18 + line21 + line22;
  const line24 = taxByAmount(line1, filingStatus, taxYear);
  const line25 = Math.min(line23, line24);

  return {
    tax: line25,
    ordinaryAlternativeTax: line24,
    breakdown: {
      line1,
      form4952Line4g,
      line2,
      line3,
      line4,
      line5,
      line6,
      line7,
      line8,
      line9,
      line10,
      line11,
      line12,
      line13,
      line14,
      line15,
      line16,
      line17,
      line18,
      line19,
      line20,
      line21,
      line22,
      line23,
      line24,
      line25,
    },
  };
}
