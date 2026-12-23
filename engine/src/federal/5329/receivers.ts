/*
 * The prior-year excess that this year's room absorbs, for the IRA Deduction
 * Worksheet line 11 (Schedule 1 line 20). On a return that is not joint it
 * reads the first Form 5329, the taxpayer's. On a joint return each column
 * takes the excess of that spouse's own Part III, by owner, because the first
 * Form 5329 can be the spouse's. Form 8889 line 13 reads each spouse's own
 * Part VII the same way (8889/priorExcess.ts).
 */

import type { IraOwner } from "../../facts/index.js";
import type { LineAmount } from "../../lineAmount.js";
import { atLeast, numberOrBlank, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { absorbedIntoDeduction } from "./excessParts.js";
import type { Form5329FilingInfo } from "./filingInfo.js";

type ReturnFields = { readonly [fieldId: string]: unknown };

const amountOf = (form: ReturnFields, fieldId: string): number => numberOrBlank(form[fieldId]) ?? 0;

/* The smaller of the room line and the prior excess less the lines that came out of it. */
function absorbed(form: ReturnFields, prior: string, room: string, outflows: string[]): number {
  const priorExcess = amountOf(form, prior);
  if (priorExcess <= 0) return 0;
  const left = atLeast(0, priorExcess - sum(...outflows.map((id) => amountOf(form, id))));
  return Math.min(amountOf(form, room), left);
}

/*
 * "Also include on line 11a or 11b of the IRA Deduction Worksheet—Schedule 1,
 * Line 20 ... the smaller of: Form 5329, line 10; or The excess, if any, of
 * Form 5329, line 9, over the sum of Form 5329, lines 11 and 12"
 * (irs-5329-inst-2025::sec::line-10::b01).
 */
export const iraAbsorbedPriorExcess = (form: ReturnFields): number =>
  absorbed(
    form,
    "form-5329.0.line.9_traditional_ira_prior_excess",
    "form-5329.0.line.10_traditional_ira_contribution_shortfall",
    [
      "form-5329.0.line.11_traditional_ira_distributions_in_income",
      "form-5329.0.line.12_traditional_ira_prior_excess_distributions",
    ],
  );

/*
 * The same amount for one spouse on a joint return (line 11a or 11b): 0 with
 * no Part III, Part III's gap, or undefined while Part III waits.
 */
export function iraAbsorbedPriorExcessOf(
  info: Pick<Form5329FilingInfo, "form5329Filers">,
  owner: IraOwner,
): LineAmount {
  const part = info.form5329Filers?.find((filer) => filer.owner === owner)?.accounts.partIII;
  if (part === undefined || part.kind === "blank") return 0;
  if (part.kind === "gap") return unsupported(part.reason);
  return part.kind === "lines" ? absorbedIntoDeduction(part.lines) : undefined;
}
