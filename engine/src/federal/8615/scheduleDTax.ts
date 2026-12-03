/*
 * The child's 28% rate gain and unrecaptured section 1250 gain (Schedule D
 * lines 18 and 19) put lines 9, 15 and 17 on the Schedule D Tax Worksheet
 * (irs-8615-inst-2025::sec::line-9::b01, ::line-15::b01, ::line-17::b01).
 * The parent's or another child's such gain is a line 9 gap (resolveInfo.ts),
 * so here the child's gain is the only one.
 */

import { numberOrBlank, roundDollars, roundToPlaces } from "../../money.js";
import type { FilingStatus } from "../../values.js";
import { computeScheduleDTax } from "../../worksheets/scheduleDTax.js";
import { RATIO_PLACES, type PreferentialParts } from "./lines.js";
import type { TaxOnAmount } from "./tax.js";

/* The child's Schedule D lines 18 and 19; 0 when blank or not more than zero. */
export interface SpecialGains {
  rate28: number;
  section1250: number;
}

const positive = (value: unknown) => {
  const amount = numberOrBlank(value) ?? 0;
  return amount > 0 ? amount : 0;
};

export function childSpecialGains(form: { readonly [fieldId: string]: unknown }): SpecialGains {
  return {
    rate28: positive(form["schedule-d.1.line.18_rate_gain_worksheet_amount"]),
    section1250: positive(form["schedule-d.1.line.19_unrecaptured_sec1250_gain"]),
  };
}

export const hasSpecialGain = (gains: SpecialGains) => gains.rate28 + gains.section1250 > 0;

/*
 * Worksheets 1 and 2 for Line 11 of the Schedule D Tax Worksheet, lines 1
 * through 5 (::worksheet-1-for-line-11-of-the-schedule-d-tax::b01,
 * ::worksheet-2-for-line-11-of-the-schedule-d::b01): each gain times the net
 * capital gain on line 5 (the Line 5 Worksheet's last line) over the child's
 * net capital gain (its line 2). The decimal takes three places, as the form's
 * other decimals do (QUESTIONS.md item 20).
 */
export function specialGainsOnLine5(
  gains: SpecialGains,
  childNetCapitalGain: number,
  onLine5: PreferentialParts,
): SpecialGains {
  const line4 =
    childNetCapitalGain > 0
      ? roundToPlaces(onLine5.netCapitalGain / childNetCapitalGain, RATIO_PLACES)
      : 0;
  return {
    rate28: roundDollars(gains.rate28 * line4),
    section1250: roundDollars(gains.section1250 * line4),
  };
}

/*
 * The Schedule D Tax Worksheet on a Form 8615 amount: line 1 the amount, line 2
 * its qualified dividends, lines 3 to 5 blank (no Form 4952 election: that is
 * a gap), lines 7 and 9 its net capital gain, line 11 the special gain in it,
 * and line 35 the smaller of line 9 and Schedule D line 19
 * (::using-the-qualified-dividends-and-capital-gain-tax-worksheet::b03 through
 * ::b07; ::using-the-qualified-dividends-and-capital-gain-tax-worksheet-2::b02
 * through ::b04).
 */
export function scheduleDTaxOnAmount(
  amount: number,
  parts: PreferentialParts,
  gains: SpecialGains,
  inAmount: SpecialGains,
  filingStatus: FilingStatus,
): TaxOnAmount {
  const result = computeScheduleDTax({
    taxableIncome: amount,
    qualifiedDividends: parts.qualifiedDividends,
    form4952Line4g: 0,
    form4952Line4e: 0,
    scheduleDLine15: parts.netCapitalGain,
    scheduleDLine16: parts.netCapitalGain,
    scheduleDLine18: gains.rate28,
    scheduleDLine19: gains.section1250,
    line11: inAmount.rate28 + inAmount.section1250,
    filingStatus,
  });
  return { tax: result.tax, worksheetUsed: true };
}
