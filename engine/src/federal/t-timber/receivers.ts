/*
 * What other forms receive from Form T. One line only: Schedule 1 line 24d,
 * "reforestation amortization and expenses" (irs-1040-inst-2025::sec::line-24d::b01),
 * takes the section 194(b) deduction of the Part IV properties held for
 * investment. The stand fact feeds both Part IV and line 24d, so the amount
 * is counted once.
 *
 * The other results of Form T reach the return through answers the engine
 * already reads, and Form T sends them nothing (QUESTIONS.md, "Where the
 * results go"): the depletion deduction is the business's stated depletion
 * (Schedule C line 12); a section 631(a) gain or a Part III sale is a stated
 * sale of business property (Form 4797) or of a capital asset (Form 8949); a
 * business property's reforestation deduction is its stated expense.
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import { roundDollars } from "../../money.js";
import type { MustFileFallback, ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { FormTTimberFilingInfo } from "./filingInfo.js";
import { resolveTTimberInfo } from "./resolveInfo.js";

const STATED_AND_FORM_T =
  "Schedule 1 line 24d has a stated amount and Form T Part IV gives a section 194(b) deduction for property held for investment; the engine cannot tell whether the stated amount already holds it.";

/*
 * Schedule 1 line 24d: the stated amount with no Form T investment property;
 * Form T's deduction with no stated amount; a gap with both, or when Form T
 * cannot figure it; blank while Part IV waits for the filing status.
 */
export function scheduleOneLine24d(
  info: BaseFilingInfo & { reforestation?: number },
): number | Unsupported | undefined {
  const receipt = (info as FormTTimberFilingInfo).formTLine24d;
  if (receipt === undefined || receipt.kind === "none") return roundDollars(info.reforestation);
  if (info.reforestation !== undefined) return unsupported(STATED_AND_FORM_T);
  if (receipt.kind === "gap") return unsupported(receipt.reason);
  return receipt.kind === "waits" ? undefined : receipt.amount;
}

/* Schedule 1 files for a Form T amount on line 24d, while it waits, or with its gap. */
export function line24dFallback(inputs: ResolverInputs): MustFileFallback {
  const receipt = resolveTTimberInfo(inputs).formTLine24d;
  const counts = receipt !== undefined && receipt.kind !== "none";
  return {
    rule: "fallback: Form T Part IV reforestation for property held for investment (line 24d)",
    value: counts,
    triggeredByFactKeys: receipt?.kind === "amount" ? receipt.keys : [],
  };
}
