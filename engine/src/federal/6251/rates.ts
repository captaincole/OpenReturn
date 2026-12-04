/*
 * Form 6251's amounts that do not change with the return: the exemption chart
 * of line 5, the married-filing-separately add-on of line 4, and the 26%/28%
 * rate step of lines 7, 18 and 39.
 */

import { atLeast, roundDollars } from "../../money.js";
import type { FilingStatus } from "../../values.js";

// MANUAL EDIT: line 5 chart (irs-6251-inst-2025::sec::part-ii-alternative-minimum-tax::b01).
interface ExemptionRow {
  exemption: number;
  phaseOutStart: number;
}
const EXEMPTION_SINGLE_HOH: ExemptionRow = { exemption: 88_100, phaseOutStart: 626_350 };
const EXEMPTION_MFJ_QSS: ExemptionRow = { exemption: 137_000, phaseOutStart: 1_252_700 };
const EXEMPTION_MFS: ExemptionRow = { exemption: 68_500, phaseOutStart: 626_350 };
const EXEMPTION_BY_STATUS: Record<FilingStatus, ExemptionRow> = {
  single: EXEMPTION_SINGLE_HOH,
  head_of_household: EXEMPTION_SINGLE_HOH,
  married_filing_jointly: EXEMPTION_MFJ_QSS,
  qualifying_surviving_spouse: EXEMPTION_MFJ_QSS,
  married_filing_separately: EXEMPTION_MFS,
};
const EXEMPTION_PHASE_OUT_RATE = 0.25;
// MANUAL EDIT: line 4 add-on for MFS (irs-6251-inst-2025::sec::line-4-alternative-minimum-taxable-income::b01).
const MFS_ADD_ON_START = 900_350;
const MFS_ADD_ON_MAX = 68_500;
const MFS_ADD_ON_RATE = 0.25;

// MANUAL EDIT: the AMT rate step of lines 7, 18 and 39 (irs-6251-inst-2025::sec::line-18::b01).
const AMT_LOW_RATE = 0.26;
const AMT_HIGH_RATE = 0.28;
const AMT_RATE_BREAK = 239_100;
const AMT_RATE_BREAK_MFS = 119_550;
const AMT_HIGH_RATE_SUBTRACTION = 4_782;
const AMT_HIGH_RATE_SUBTRACTION_MFS = 2_391;

/*
 * MANUAL EDIT: Exemption Worksheet—Line 5 (irs-6251-inst-2025::sec::exemption-worksheet::b01–b02).
 * 0 means the exemption is zero: the Note skips the worksheet and line 5.
 */
export function exemptionAmount(line4: number, status: FilingStatus): number {
  const row = EXEMPTION_BY_STATUS[status];
  if (line4 <= row.phaseOutStart) return row.exemption;
  const reduction = roundDollars((line4 - row.phaseOutStart) * EXEMPTION_PHASE_OUT_RATE);
  return atLeast(0, row.exemption - reduction);
}

/* Line 4's married-filing-separately add-on: 25% of the excess over $900,350, at most $68,500. */
export function withMfsAddOn(combined: number, status: FilingStatus): number {
  if (status !== "married_filing_separately" || combined <= MFS_ADD_ON_START) return combined;
  const addOn = roundDollars((combined - MFS_ADD_ON_START) * MFS_ADD_ON_RATE);
  return combined + Math.min(MFS_ADD_ON_MAX, addOn);
}

/* MANUAL EDIT: lines 7, 18 and 39: 26% up to the break, else 28% less the subtraction. */
export function amtTaxAtRates(amount: number, status: FilingStatus): number {
  const mfs = status === "married_filing_separately";
  if (amount <= (mfs ? AMT_RATE_BREAK_MFS : AMT_RATE_BREAK)) {
    return roundDollars(amount * AMT_LOW_RATE);
  }
  const subtraction = mfs ? AMT_HIGH_RATE_SUBTRACTION_MFS : AMT_HIGH_RATE_SUBTRACTION;
  return roundDollars(amount * AMT_HIGH_RATE - subtraction);
}
