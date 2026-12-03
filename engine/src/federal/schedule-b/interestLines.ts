/*
 * Whether Schedule B line 4, taxable interest, can be figured. Line 4 is
 * "Subtract line 3 from line 2. Enter the result here and on Form 1040 or
 * 1040-SR, line 2b" (irs-1040sb-face-2025::sec::face-part-i::b01), so a gap on
 * line 2 or line 3 is a gap on line 4 and on Form 1040 line 2b, never line 2
 * alone. Form 1040 line 2b reads these too: a cross-form read sees a gap as
 * blank (defineForm.ts makeFormAccessor).
 */

import type { MustFileResolution } from "../../filingInfo.js";
import type { SavingsBondExclusion } from "../8815/filingInfo.js";
import { expenseLines } from "../8815/lines.js";
import type { Receipt } from "../passThrough/receipts.js";
import type { PayerAmount } from "./filingInfo.js";

export interface TaxableInterestInfo {
  mustFile?: Readonly<Record<string, MustFileResolution>>;
  interestPayers?: PayerAmount[];
  passThroughInterest?: Receipt;
  savingsBondExclusionGap?: string;
  savingsBondExclusion?: SavingsBondExclusion;
}

/*
 * Line 2's gap (a payer's row, the ABP Adjustment or a K-1), else line 3's:
 * Form 8815 line 14 when the form files and its line 9 is a gap (bindings.ts line 3).
 */
export function taxableInterestGap(info: TaxableInterestInfo): string | undefined {
  const payerGap = info.interestPayers?.find((payer) => payer.gap !== undefined)?.gap;
  if (payerGap !== undefined) return payerGap;
  if (info.passThroughInterest?.kind === "unsupported") return info.passThroughInterest.reason;
  if (info.mustFile?.["form-8815"]?.value !== true) return undefined;
  return info.savingsBondExclusionGap;
}

/* Line 2 waits: a row's amount is not known yet (an exchange rate, the section 171 answer) or a K-1's. */
export function taxableInterestWaits(info: TaxableInterestInfo): boolean {
  const rowWaits = (info.interestPayers ?? []).some((payer) => payer.amount === undefined);
  return rowWaits || info.passThroughInterest?.kind === "waiting";
}

const FORM_8815_LINE_9 = "form-8815.0.line.9_modified_adjusted_gross_income";
const FORM_8815_LINE_14 = "form-8815.0.line.14_excludable_bond_interest";

/* Reads another form's line: an accessor indexed by a full field id. */
type CrossFormRead = { readonly [fieldId: string]: unknown };

/*
 * Line 3 waits: Form 8815 files and its line 14 is blank, but the form did not
 * stop. It stops at line 4 ("If zero or less, stop", line 8 blank) or at line
 * 9's Note (modified AGI at or above the end of the phase-out range); then
 * nothing is excluded and line 4 is line 2. Otherwise line 14 waits for a line
 * the Line 9 Worksheet reads, or for the filing status (no limits), and each
 * of those lists its own answer. A gap is taxableInterestGap's.
 */
export function savingsBondExclusionWaits(form: CrossFormRead, info: TaxableInterestInfo): boolean {
  if (info.mustFile?.["form-8815"]?.value !== true) return false;
  if (typeof form[FORM_8815_LINE_14] === "number") return false;
  const exclusion = info.savingsBondExclusion;
  if (exclusion === undefined) return true;
  const { line8 } = expenseLines(exclusion.line2, exclusion.line3, exclusion.worksheet);
  if (line8 === undefined) return false;
  const line9 = form[FORM_8815_LINE_9];
  if (typeof line9 !== "number") return true;
  const limits = exclusion.limits;
  return limits === undefined || line9 < limits.start + limits.range;
}
