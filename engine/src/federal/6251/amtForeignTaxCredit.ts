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

import { atLeast, numberOrBlank, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form1116Set, isGap, type AmountsOf, type Value } from "../1116/copies.js";
import type { Form1116CategoryInfo, Form1116FilingInfo } from "../1116/filingInfo.js";
import { foreignPreferential, type Limitation } from "../1116/limitation.js";
import { qualifiesForAdjustmentException, worksheetForLine18 } from "../1116/lines.js";
import { returnAmounts, type Accessor } from "../1116/returnAmounts.js";
import type { ForeignTaxSource } from "../1116/sources.js";
import { capitalGainSharesOf } from "../1116/worksheetA.js";
import type { AmtInfo } from "./adjustments.js";

const line = (id: string) => `form-6251.${id}`;
const LINE_2G = line("0.line.2g_private_activity_bond_interest");
const LINE_2H = line("0.line.2h_qualified_small_business_stock");
const LINE_2I = line("0.line.2i_incentive_stock_options");
const LINE_2K = line("0.line.2k_disposition_of_property");
const LINE_4 = line("0.line.4_alternative_minimum_taxable_income");
const LINE_7 = line("0.line.7_tax_on_line_6");
const LINE_12 = line("1.line.12_amount_from_line_6");
const LINE_17 = line("1.line.17_line_12_minus_16");
const LINE_23 = line("1.line.23_amount_taxed_at_zero");
const LINE_30 = line("1.line.30_smaller_line_24_or_29");
const LINE_33 = line("1.line.33_line_22_minus_32");
const LINE_36 = line("1.line.36_line_12_minus_35");
const LINE_38 = line("1.line.38_add_lines_18_31_34_37");
const LINE_39 = line("1.line.39_tax_on_line_12");

/* "the applicable rate specified in section 55(b)(1)" (usc-26-2025::sec::s59::a-1): its top rate. */
export const AMT_HIGH_TAX_RATE = 0.28;
/* Steps 2 and 4: the line 17 limit of the adjustment exception. */
const EXCEPTION_LINE_17_LIMIT = 239_100;
const EXCEPTION_LINE_17_LIMIT_MFS = 119_550;

const FOREIGN_GAIN_GAP =
  "The AMT Form 1116 adjusts the capital gains for the tax rates, and a Schedule D filer's foreign capital gain distributions then go through Worksheet B or Pub. 514 (irs-6251-inst-2025::sec::foreign-earned-income-tax-worksheet-line-7::b08–b10), which the engine does not figure.";

// Step 2 (::b06, b07): the factors for amounts taxed at 15% and at 20%.
const AMT_FIFTEEN_RATE_FACTOR = 0.5357;
const AMT_TWENTY_RATE_FACTOR = 0.7143;
// Step 4 (::b12): the AMT Worksheet for Line 18's factors of lines 5, 7 and 9.
const AMT_WORKSHEET_FACTORS = { line5: 0.1071, line7: 0.2857, line9: 0.4643 };

/*
 * Steps 2 and 4: the AMT adjustments of the qualified dividends and gains, and
 * the AMT Worksheet for Line 18, are needed.
 */
function needsAmtAdjustments(
  form: Accessor,
  info: Form1116FilingInfo,
  qdcgLine5: number,
  sources: ReadonlyArray<ForeignTaxSource>,
): boolean {
  if (numberOrBlank(form[LINE_12]) === undefined) return false;
  const line17 = sum(form[LINE_17]);
  if (!(sum(form[LINE_38]) < sum(form[LINE_39]) && line17 > 0)) return false;
  const status = info.filingStatus;
  if (status === undefined) return false;
  const limit =
    status === "married_filing_separately" ? EXCEPTION_LINE_17_LIMIT_MFS : EXCEPTION_LINE_17_LIMIT;
  const exception =
    qualifiesForAdjustmentException(status, qdcgLine5, foreignPreferential(sources)) &&
    line17 <= limit;
  return !exception;
}

/* Step 2's rate bands and Step 4's line 18, read from Form 6251 Part III. */
function amtAdjustments(form: Accessor, line4: number) {
  const zeroRate = sum(form[LINE_23]);
  const fifteenRate = sum(form[LINE_30]);
  const twentyRate = sum(form[LINE_33]);
  const worksheet = worksheetForLine18(
    line4,
    { line4: sum(form[LINE_36]), line6: twentyRate, line8: fifteenRate, line10: zeroRate },
    AMT_WORKSHEET_FACTORS,
  );
  return {
    bands: {
      zeroRate,
      fifteenRate,
      twentyRate,
      fifteenRateFactor: AMT_FIFTEEN_RATE_FACTOR,
      twentyRateFactor: AMT_TWENTY_RATE_FACTOR,
    },
    line18Amount: worksheet.line1 - worksheet.line11,
  };
}

const AMT_GAINS_GAP =
  "Line 2k has an amount, so the AMT Schedule D differs from the regular one, and Worksheet A of the AMT Form 1116 reads its line 16 (irs-6251-inst-2025::sec::foreign-earned-income-tax-worksheet-line-7::b04), which the engine does not figure.";

/*
 * With no rate adjustment, a Schedule D filer's foreign gains go through
 * Worksheet A as on the regular form (1116/worksheetA.ts), on the AMT
 * Schedule D line 16: the regular one unless line 2k has an amount.
 */
function withWorksheetA(
  form: Accessor,
  info: Form1116FilingInfo,
  sources: ReadonlyArray<ForeignTaxSource>,
  limitation: Limitation,
): Limitation | Unsupported | undefined {
  const shares = capitalGainSharesOf(form, info, sources);
  if (shares === undefined) return limitation;
  if ("unsupported" in shares) return shares;
  if (sum(form[LINE_2K]) !== 0) return unsupported(AMT_GAINS_GAP);
  return { ...limitation, capitalGainShares: shares };
}

/* Step 2's lines 1a, 3a and 3e, and Step 4's line 18, on the regular Form 1116's amounts. */
function amtLimitation(
  form: Accessor,
  info: Form1116FilingInfo,
  sources: ReadonlyArray<ForeignTaxSource>,
): Limitation | Unsupported | undefined {
  const amounts = returnAmounts(form, info);
  if (amounts === undefined || "unsupported" in amounts) return amounts;
  const line4 = numberOrBlank(form[LINE_4]);
  if (line4 === undefined) return undefined;
  const itemizes = info.useItemizedDeductions === true;
  const amtIncome = sum(...[LINE_2G, LINE_2H, LINE_2I].map((id) => atLeast(0, form[id])));
  const amtAmounts = {
    ...amounts,
    line3a: itemizes ? sum(form["schedule-a.0.line.4_net_medical_dental"]) : 0,
    line3e: amounts.line3e + amtIncome,
  };
  if (!needsAmtAdjustments(form, info, amounts.qdcg.line5, sources)) {
    return withWorksheetA(form, info, sources, { amounts: amtAmounts, line18Amount: line4 });
  }
  const foreignGains = sum(...sources.map((source) => source.capitalGainDistributions));
  if (info.mustFile?.["schedule-d"]?.value === true && foreignGains > 0) {
    return unsupported(FOREIGN_GAIN_GAP);
  }
  return { amounts: amtAmounts, ...amtAdjustments(form, line4) };
}

/*
 * Line 10 of an AMT Form 1116: the stated AMTFTC carryover. Like the AMT Form
 * 4952 carryover of line 2c, it is taken as 0 when the regular carryover is 0,
 * and asked only when the regular one is above 0 (resolveInfo.ts). Undefined
 * while either waits.
 */
export function amtCarryoverOf(each: Form1116CategoryInfo, info: AmtInfo): number | undefined {
  if (each.carryover === undefined) return undefined;
  if (each.carryover <= 0) return 0;
  return info.amtForeignTaxCarryover?.[each.category];
}

const amtAmountsOf =
  (info: AmtInfo): AmountsOf =>
  (form, filingInfo, foreignTax) => ({
    limitation: amtLimitation(form, filingInfo, foreignTax.sources),
    line20: numberOrBlank(form[LINE_7]),
    carryoverOf: (each) => amtCarryoverOf(each, info),
    highTaxRate: AMT_HIGH_TAX_RATE,
  });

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
