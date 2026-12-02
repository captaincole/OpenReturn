/*
 * The prior-year excess that this year's room absorbs, for the deduction
 * lines that take it: the IRA Deduction Worksheet line 11 (Schedule 1 line
 * 20) and Form 8889 line 13. Each reads the first Form 5329, the taxpayer's:
 * both lines are the taxpayer's (Schedule 1 line 20 is a gap on a joint
 * return; Part VII is figured for the taxpayer's Form 8889 only).
 */

import { atLeast, numberOrBlank, sum } from "../../money.js";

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

/* "Also include on your 2025 Form 8889, line 13, the smaller of: Form 5329, line 43; or The excess, if any, of Form 5329, line 42, over Form 5329, line 44" (::line-43::b01). */
export const hsaAbsorbedPriorExcess = (form: ReturnFields): number =>
  absorbed(
    form,
    "form-5329.1.line.42_hsa_prior_excess_contributions",
    "form-5329.1.line.43_hsa_contributions_under_maximum",
    ["form-5329.1.line.44_hsa_distributions"],
  );
