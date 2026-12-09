/*
 * The amounts of the AMT Forms 1116 (Form 6251 line 8; amtForeignTaxCredit.ts
 * has the steps and the sources): lines 1a, 3a, 3e, 10, 18 and 20, and the
 * high-taxed rate, for Form 1116's own functions (1116/copies.ts form1116Set).
 * A module of its own: the regular Form 1116 also figures the AMT credit, to
 * test its adjustment exception (1116/amtException.ts), and this file imports
 * nothing that figures a set of forms.
 */

import { atLeast, numberOrBlank, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { FilingStatus } from "../../values.js";
import type { AmountsOf } from "../1116/copies.js";
import type { Form1116CategoryInfo, Form1116FilingInfo } from "../1116/filingInfo.js";
import { foreignPreferential, type Limitation } from "../1116/limitation.js";
import {
  isGap,
  qualifiesForAdjustmentException,
  worksheetForLine18,
  type Value,
} from "../1116/lines.js";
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
/*
 * Steps 2 and 4: the line 17 limit of the adjustment exception, the top of the
 * 26% band: "the rate of tax imposed on such taxpayer's alternative minimum
 * taxable income (excluding net capital gain and any qualified dividend
 * income) under section 55 does not exceed 26 percent" (cfr-26-2025::sec::s1.904(b)-1::b-3-p2).
 */
const EXCEPTION_LINE_17_LIMIT = 239_100;
const EXCEPTION_LINE_17_LIMIT_MFS = 119_550;

export const amtExceptionLine17Limit = (status: FilingStatus): number =>
  status === "married_filing_separately" ? EXCEPTION_LINE_17_LIMIT_MFS : EXCEPTION_LINE_17_LIMIT;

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
  const limit = amtExceptionLine17Limit(status);
  const exception =
    info.foreignTax?.electAdjustmentException !== false &&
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
export function amtCarryoverOf(each: Form1116CategoryInfo, info: AmtInfo): Value {
  if (each.carryover === undefined || isGap(each.carryover)) return each.carryover;
  if (each.carryover <= 0) return 0;
  return info.amtForeignTaxCarryover?.[each.category];
}

/* The AMT Forms 1116's amounts, for form1116Set. */
export const amtAmountsOf =
  (info: AmtInfo): AmountsOf =>
  (form, filingInfo, foreignTax) => ({
    limitation: amtLimitation(form, filingInfo, foreignTax.sources),
    line20: numberOrBlank(form[LINE_7]),
    carryoverOf: (each) => amtCarryoverOf(each, info),
    highTaxRate: AMT_HIGH_TAX_RATE,
  });
