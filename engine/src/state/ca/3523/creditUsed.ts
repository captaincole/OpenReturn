/*
 * The research credit the return takes: FTB 3523 line 38, code 183 in
 * Schedule P (540) Section B2 ("Offset Tax in Section: B2",
 * ca-540-sched-p-inst-2025::sec::credit-table::b03). Line 38 holds the
 * non-passive credit (line 35), the passive credit FTB 3801-CR allows (line
 * 36) and the non-passive carryover (line 37), so the research credit has one
 * Section B2 row whose amount is line 38. FTB 3801-CR's credit list
 * (3801-cr/creditUsed.ts) takes it in place of the passive research credit
 * alone; with no FTB 3523 the list is FTB 3801-CR's, as before.
 *
 * It reads FTB 3523 by field id only, so 3801-cr/creditUsed.ts can import it
 * with no import circle. `read` takes a full field id.
 */

import { isGap } from "../../../federal/3800/cells.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { SEPARATE_RETURN_GAP } from "./figures.js";
import { limitCanBind } from "./lines.js";

type ReadField = (fieldId: string) => unknown;

export const LINE_38 = "form-3523.1.line.38_total_research_credit";
const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3523 = (info: BaseFilingInfo) => files(info, "form-3523");
export const files540NR = (info: BaseFilingInfo) => files(info, "form-540nr");

export const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is above $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3523-inst-2025::sec::federal-state-conformity::b03, ::line-41-credit-amount-to-be-elected-as-refundable-in-future-years::b01) can apply to the research credit; the engine does not figure them.",
);
const NONRESIDENT_RETURN = unsupported(
  "The research credit on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not fill for this credit.",
);
const SEPARATE_RETURN = unsupported(SEPARATE_RETURN_GAP);

/*
 * Line 38, the research credit to offset tax; null with no FTB 3523; a gap
 * (a Form 540NR return, a separate return, or a tax above the $5,000,000
 * limit); undefined while it waits.
 */
export function researchCreditTotal(
  read: ReadField,
  info: BaseFilingInfo,
): number | null | Unsupported | undefined {
  if (!files3523(info)) return null;
  if (files540NR(info)) return NONRESIDENT_RETURN;
  if (info.californiaFilingStatus === "married_filing_separately") return SEPARATE_RETURN;
  const value = read(LINE_38);
  if (isGap(value)) return value;
  const total = numberOrBlank(value);
  if (total === undefined || total <= 0) return total;
  const tax = numberOrBlank(read(FORM_540_LINE_35));
  if (tax === undefined) return undefined;
  return limitCanBind(tax) ? OVER_BUSINESS_CREDIT_LIMIT : total;
}
