/*
 * What Form 4797 sends to other lines: Schedule 1 line 4 (line 18b), Schedule D
 * line 11 (the section 1231 gain of line 7 or 9) and Schedule D line 19 (the
 * Unrecaptured Section 1250 Gain Worksheet). Each is a gap while the form's
 * summary is one, and blank while the line 8 answer is missing. Only line 18b
 * takes a passive rental's allowed loss: the resolver keeps lines 7–18b a gap
 * when the allowed loss could change what Schedule D reads (resolveInfo.ts).
 */

import { isUnsupported } from "../../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { unrecapturedSection1250Gain } from "../../worksheets/unrecapturedSection1250.js";
import type { FieldReader } from "../8582/allocation.js";
import type { Form4797FilingInfo } from "./filingInfo.js";
import { form4797AfterPassiveLimit } from "./passiveLimit.js";

type Amount = number | Unsupported | undefined;

export const form4797Files = (info: Form4797FilingInfo): boolean =>
  info.mustFile?.["form-4797"]?.value === true;

function summaryGap(info: Form4797FilingInfo): Unsupported | undefined {
  const gap = info.form4797Gap ?? info.form4797SummaryGap;
  return gap === undefined ? undefined : unsupported(`Form 4797: ${gap}`);
}

/*
 * Schedule 1 line 4: Form 4797 line 18b (the form's line 18b text), with a
 * passive rental's loss as Form 8582 allows it (passiveLimit.ts). `read` reads
 * other forms' fields by full id.
 */
export function scheduleOneLine4(info: Form4797FilingInfo, read: FieldReader): Amount {
  const gap = summaryGap(info);
  if (gap) return gap;
  // Line 35's recapture that no schedule on the return takes: total income would leave it out (resolveInfo.ts).
  if (info.form4797IncomeGap) return unsupported(info.form4797IncomeGap);
  const lines = form4797AfterPassiveLimit(read, info);
  return isUnsupported(lines) ? unsupported(`Form 4797: ${lines.reason}`) : lines?.line18b;
}

/*
 * Schedule D line 11: line 7's gain with no nonrecaptured losses
 * (irs-4797-inst-2025::sec::line-7::b01), or line 9's (line-9::b01).
 */
export function scheduleDGainFromForm4797(info: Form4797FilingInfo): Amount {
  return summaryGap(info) ?? info.form4797?.scheduleDGain;
}

/* What the Unrecaptured Section 1250 Gain Worksheet reads from the rest of the return. */
export interface WorksheetReturnAmounts {
  /* Schedule D line 7 and line 14 (a positive amount). */
  scheduleDLine7?: number;
  scheduleDLine14?: number;
  /* Form 1099-DIV box 2b, every payer: worksheet line 11. */
  dividendUnrecaptured1250?: number;
  /* A gap for worksheet lines 4, 5, 11, 12 or 14 (a Form 6252 sale, a K-1 amount, a 28% rate gain), or undefined. */
  otherSourceGap?: Unsupported;
  /* Form 6252: worksheet line 4 (trade or business property) and line 12 (no entry in Form 4797 Part I). */
  installmentSales?: number;
  installmentNotInPartI?: number;
  /* A Form 6252 amount for the worksheet waits for an answer: the line is blank. */
  installmentWaits?: boolean;
  /* Worksheet line 5: a K-1 from a partnership or an S corporation. */
  partnershipOrSCorporation?: number;
  /* Worksheet line 11, besides Form 1099-DIV box 2b: a K-1 from an estate or a trust. */
  estateOrTrust?: number;
  /* Worksheet line 14: lines 1 through 4 of the 28% Rate Gain Worksheet, or 0. */
  rate28Gain?: number;
}

/*
 * Schedule D line 19 = worksheet line 18 when it is more than zero
 * (irs-1040sd-inst-2025::sec::unrecaptured-section-1250-gain-worksheet-line-19::b04).
 * Lines 4 and 12 take Form 6252's unrecaptured section 1250 gain
 * (irs-1040sd-inst-2025::sec::line-4::b01, line-12::b01; 6252/lines.ts). Line 10
 * and the rest of line 12 are 0: no partnership interest sale or other section
 * 1250 sale outside Part I has a fact. Without Form 4797 the worksheet skips
 * lines 1 through 9: "If you aren't reporting a gain on Form 4797, line 7, skip
 * lines 1 through 9 and go to line 10" (::b01).
 */
export function scheduleDLine19FromForm4797(
  info: Form4797FilingInfo,
  amounts: WorksheetReturnAmounts,
): Amount {
  const files = form4797Files(info);
  const gap = (files ? summaryGap(info) : undefined) ?? amounts.otherSourceGap;
  if (gap) return gap;
  const lines = files ? info.form4797 : undefined;
  if (files && (lines === undefined || lines.waitsForLine8)) return undefined;
  if (amounts.installmentWaits) return undefined;
  const line7 = numberOrBlank(amounts.scheduleDLine7) ?? 0;
  const result = unrecapturedSection1250Gain({
    form4797Line7Gain: lines?.line7,
    form4797Line8: lines?.line8,
    section1250Properties: files ? (info.form4797Section1250 ?? []) : [],
    installmentSales: amounts.installmentSales ?? 0,
    partnershipOrSCorporation: amounts.partnershipOrSCorporation ?? 0,
    partnershipInterestSale: 0,
    reportedOnStatements: roundDollars(
      sum(amounts.dividendUnrecaptured1250, amounts.estateOrTrust),
    ),
    notInPartI: amounts.installmentNotInPartI ?? 0,
    rate28Gain: amounts.rate28Gain ?? 0,
    scheduleDLine7Loss: atLeast(0, -line7),
    longTermLossCarryover: numberOrBlank(amounts.scheduleDLine14) ?? 0,
  });
  return result.line18 > 0 ? result.line18 : undefined;
}
