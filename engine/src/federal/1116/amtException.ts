/*
 * The adjustment exception and the AMT. "If you are subject to the AMT, see
 * the special rules in Regulations section 1.904(b)-1(b)(3)"
 * (irs-1116-inst-2025::sec::qualified-dividends-and-capital-gain-tax::b02,
 * individuals-who-completed-a-qualified-dividends::b02): a taxpayer "subject
 * to alternative minimum tax under section 55 ... may make such election if
 * the rate of tax imposed on such taxpayer's alternative minimum taxable
 * income (excluding net capital gain and any qualified dividend income) under
 * section 55 does not exceed 26 percent" (cfr-26-2025::sec::s1.904(b)-1::b-3-p2).
 * That rate is above 26% when Form 6251 line 17 (line 12 less the adjusted
 * net capital gain) is above the 26% band (6251/amtAmounts.ts).
 *
 * DECISION (2026-12-03, by the author, 1116-1): "subject to the AMT" is tested
 * on the return with the exception taken: Form 6251 line 9 (with the AMT
 * foreign tax credit) above line 10 figured with the regular credit that the
 * exception gives. The texts give no order, and the test is circular: the AMT
 * counts the regular credit, and the regular credit counts the exception. A
 * taxpayer who takes the exception and is then subject to the AMT may not take
 * it; one who is not subject to the AMT with it keeps it. Tested the other
 * way, the answer can flip back and forth, and the engine's passes would not
 * settle.
 */

import { atLeast, numberOrBlank } from "../../money.js";
import type { Unsupported } from "../../types.js";
import { amtExceptionLine17Limit } from "../6251/amtAmounts.js";
import { regularTaxBeforeCredit } from "../6251/regularTax.js";
import type { Form1116FilingInfo } from "./filingInfo.js";
import { isGap, type Value } from "./lines.js";
import type { Accessor } from "./returnAmounts.js";

const LINE_7 = "form-6251.0.line.7_tax_on_line_6";
const LINE_17 = "form-6251.1.line.17_line_12_minus_16";

/*
 * Form 6251 line 17 is above the 26% band: the exception then needs the filer
 * not to be subject to the AMT. False with no Form 6251 (no AMT) or no Part III.
 */
export function above26PercentBand(form: Accessor, info: Form1116FilingInfo): boolean {
  if (info.mustFile?.["form-6251"]?.value !== true || info.filingStatus === undefined) return false;
  const line17 = numberOrBlank(form[LINE_17]);
  return line17 !== undefined && line17 > amtExceptionLine17Limit(info.filingStatus);
}

/*
 * Subject to the AMT with the exception's regular credit: Form 6251 line 9
 * (line 7 less the AMT foreign tax credit, which applies only when line 10 is
 * below line 7) above line 10. A gap or a wait in either credit, or in the
 * regular tax, passes on.
 */
export function subjectToAmt(
  form: Accessor,
  info: Form1116FilingInfo,
  regularCredit: Value,
  amtCredit: Value,
): boolean | Unsupported | undefined {
  const line7 = numberOrBlank(form[LINE_7]);
  if (line7 === undefined) return false;
  if (regularCredit === undefined || isGap(regularCredit)) return regularCredit;
  const before = regularTaxBeforeCredit(form, info);
  if (before === undefined || isGap(before)) return before;
  const line10 = atLeast(0, before.tax - regularCredit - before.partnerReduction);
  if (line10 >= line7) return false;
  if (amtCredit === undefined || isGap(amtCredit)) return amtCredit;
  return line7 - amtCredit > line10;
}
