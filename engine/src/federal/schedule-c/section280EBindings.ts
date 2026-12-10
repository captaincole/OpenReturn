/*
 * The Schedule C lines a business subject to IRC 280E leaves blank.
 *
 * DECISION (2026-12-10, by the author, schedule-c-2): such a business claims
 * no expense, so Part II (lines 8 to 28), line 30, Part IV and Part V are
 * blank, Form 8829 does not file, and line 29 is line 7.
 * - IRC 280E: "No deduction or credit shall be allowed for any amount paid or
 *   incurred during the taxable year in carrying on any trade or business if
 *   such trade or business ... consists of trafficking in controlled
 *   substances" (usc-26-2025::sec::s280e::text).
 * - Schedule C Part V: "Include all ordinary and necessary business expenses
 *   not deducted elsewhere on Schedule C" (irs-1040sc-inst-2025::sec::part-v::b01),
 *   and line 28 adds lines 8 through 27b (the form face); no IRS text says how
 *   a disallowed expense prints.
 * The form's lines are deductions claimed, and the form's arithmetic has no
 * line that takes a disallowed amount back out, so the engine prints none of
 * them rather than the expenses and a negative line. Cost of goods sold stays
 * in Part III and on line 4: gross income is "the total sales, less the cost
 * of goods sold" (cfr-26-2025::sec::s1.61-3::a), and 280E reaches only
 * deductions. Example: $900,000 of receipts, $420,000 of cost of goods sold
 * and $310,000 of expenses give line 29 $480,000, not $170,000.
 */

import type { BindingFn } from "../../defineForm.js";
import type { BusinessFactValue } from "../../facts/index.js";
import type { ScheduleCFilingInfo } from "./filingInfo.js";
import { deniedBy280E } from "./subjectTo280E.js";
import type { ScheduleC } from "./types.js";

type Bindings = Partial<{ [K in keyof ScheduleC]: BindingFn<ScheduleC, ScheduleCFilingInfo, K> }>;
type AnyBinding = BindingFn<ScheduleC, ScheduleCFilingInfo, keyof ScheduleC>;

/*
 * The lines whose bindings check a gap or a hold before they read the
 * expense: under 280E none of them is claimed. The other Part II, Part IV
 * and Part V lines read the expenses through partIIKnown (bindings.ts), which
 * gives them no business.
 */
const NOT_CLAIMED: ReadonlyArray<keyof ScheduleC> = [
  "0.line.9",
  "0.line.13",
  "0.line.16a",
  "0.line.16b",
  "0.line.26",
  "0.line.27a",
  "0.line.28",
  "0.line.30_home_sq_ft",
  "0.line.30_business_sq_ft",
  "0.line.30",
];

/* The bindings, with each NOT_CLAIMED line blank for a business subject to 280E. */
export function withSection280E(
  businessOf: (info: ScheduleCFilingInfo) => BusinessFactValue | undefined,
  bindings: Bindings,
): Bindings {
  const wrapped: Record<string, AnyBinding> = { ...(bindings as Record<string, AnyBinding>) };
  for (const field of NOT_CLAIMED) {
    const binding = bindings[field] as AnyBinding | undefined;
    if (binding === undefined) continue;
    wrapped[field] = (form, info) => {
      const business = businessOf(info);
      return business && deniedBy280E(business) ? undefined : binding(form, info);
    };
  }
  return wrapped as Bindings;
}
