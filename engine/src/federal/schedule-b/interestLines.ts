/*
 * Whether Schedule B line 4, taxable interest, can be figured. Line 4 is
 * "Subtract line 3 from line 2. Enter the result here and on Form 1040 or
 * 1040-SR, line 2b" (irs-1040sb-face-2025::sec::face-part-i::b01), so a gap on
 * line 2 or line 3 is a gap on line 4 and on Form 1040 line 2b, never line 2
 * alone. Form 1040 line 2b reads these too: a cross-form read sees a gap as
 * blank (defineForm.ts makeFormAccessor).
 */

import type { MustFileResolution } from "../../filingInfo.js";
import type { Receipt } from "../passThrough/receipts.js";
import type { PayerAmount } from "./filingInfo.js";

export interface TaxableInterestInfo {
  mustFile?: Readonly<Record<string, MustFileResolution>>;
  interestPayers?: PayerAmount[];
  passThroughInterest?: Receipt;
  savingsBondExclusionGap?: string;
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
