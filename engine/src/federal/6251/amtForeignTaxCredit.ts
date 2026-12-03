/*
 * Form 6251 line 8, the AMT foreign tax credit (AMTFTC), when Form 1116 files.
 * "You will figure the AMTFTC using the same limitation rules that apply to the
 * foreign tax credit for regular tax purposes, but with AMT amounts"
 * (irs-6251-inst-2025::sec::line-8-alternative-minimum-tax-foreign-tax::b01): one
 * AMT Form 1116 for each category, figured here with Form 1116's own functions
 * (1116/copies.ts form1116Set) and these amounts, by the steps of
 * irs-6251-inst-2025::sec::foreign-earned-income-tax-worksheet-line-7::b04–b13:
 *
 * - Step 2, Part I "using only income and deductions that are allowed for the
 *   AMT": line 3a takes no standard deduction and no taxes (Form 6251 line 2a
 *   adds them back), so it is Schedule A line 4 (medical) for a filer who
 *   itemizes and 0 for one who does not. Line 3e, gross income from all sources,
 *   adds the income that AMTI holds and taxable income does not: lines 2g
 *   (private activity bond interest), 2h (the excluded small business stock
 *   gain) and 2i (the incentive stock option spread). The other adjustments are
 *   deductions, not gross income (own reading, QUESTIONS.md).
 * - "When applying the separate categories of income, use the applicable AMT
 *   rate instead of the regular tax rate to determine if any income is
 *   high-taxed" (::b04; usc-26-2025::sec::s59::a-1, (C)): 28%.
 * - Step 3: line 10 is the AMTFTC carryover (amtCarryoverOf).
 * - Step 4: line 18 is Form 6251 line 4. Step 5: line 20 is Form 6251 line 7.
 * - Step 6: line 8 is line 35 of the first AMT Form 1116.
 *
 * Steps 2 and 4 adjust the foreign qualified dividends and capital gain
 * distributions and take line 18 from an AMT Worksheet for Line 18 when Part
 * III of Form 6251 is completed, line 38 is smaller than line 39 and line 17 is
 * more than 0, unless the adjustment exception applies and line 17 is at most
 * $239,100 ($119,550 if married filing separately) (::b05–b07, b11): line 1a
 * multiplies the amounts taxed at 15% by 0.5357 and at 20% by 0.7143 and leaves
 * out those at 0%, spread over Form 6251 lines 30, 33 and 23 as the regular
 * form spreads them (1116/partI.ts adjustedPreferential); the worksheet takes
 * lines 4, 6, 8 and 10 from Form 6251 lines 36, 33, 30 and 23, with the factors
 * 0.1071, 0.2857 and 0.4643 (::b12; 1116/lines.ts worksheetForLine18). A
 * Schedule D filer with foreign capital gain distributions goes through
 * Worksheet A or B or Pub. 514 (::b08–b10): with no rate adjustment, Worksheet
 * A as on the regular form (withWorksheetA); with one, Worksheet B or Pub. 514,
 * a gap as on the regular Form 1116.
 *
 * DECISION (2026-12-02, by the author, 6251-2): the engine figures the AMTFTC
 * without the simplified limitation election. Text A: "Complete Part I of each
 * AMT Form 1116 using only income and deductions that are allowed for the AMT"
 * (::b04, Step 2; usc-26-2025::sec::s59::a-1, (B)). Text B: "You may elect to use
 * a simplified section 904 limitation ... you will use the same net foreign
 * source income for AMT that you used for regular tax"
 * (irs-6251-inst-2025::sec::simplified-limitation-election::b01;
 * usc-26-2025::sec::s59::a-3). The engine follows Text A: it is the rule with no
 * election, and the election binds every later year and can be made only for
 * the first year a filer claims an AMTFTC, which no fact records.
 */

import { unsupported } from "../../types.js";
import { form1116Set, isGap, type Value } from "../1116/copies.js";
import type { Accessor } from "../1116/returnAmounts.js";
import type { AmtInfo } from "./adjustments.js";
import { amtAmountsOf } from "./amtAmounts.js";

export { AMT_HIGH_TAX_RATE, amtCarryoverOf } from "./amtAmounts.js";

/* The AMT Forms 1116, figured with Form 1116's own functions. */
export const amtForm1116Set = (form: Accessor, info: AmtInfo) =>
  form1116Set(form, info, amtAmountsOf(info));

/* Line 8 with Form 1116: line 35 of the first AMT Form 1116; the boycott reduction's gap stays. */
export function amtForeignTaxCreditOf(form: Accessor, info: AmtInfo): Value {
  const boycottGap = info.foreignTax?.boycottGap;
  if (boycottGap !== undefined) return unsupported(boycottGap);
  const set = amtForm1116Set(form, info);
  if (set === undefined || isGap(set)) return set;
  const { partIV } = set;
  return partIV === undefined || isGap(partIV) ? partIV : partIV.line35;
}
