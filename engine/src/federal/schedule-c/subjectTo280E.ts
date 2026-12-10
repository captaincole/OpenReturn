/*
 * IRC 280E: "No deduction or credit shall be allowed for any amount paid or
 * incurred during the taxable year in carrying on any trade or business if
 * such trade or business ... consists of trafficking in controlled substances
 * (within the meaning of schedule I and II of the Controlled Substances Act)
 * which is prohibited by Federal law" (usc-26-2025::sec::s280e::text).
 *
 * DECISION (2026-12-10, schedule-c-1): the engine applies IRC 280E to a
 * Schedule C business that the facts say is subject to it.
 * - IRC 280E, above: no deduction for such a business.
 * - Schedule CA (540): "Under federal law, deductions for business expenses
 *   of a trade or business paid or incurred during the taxable year in
 *   conducting commercial cannabis activity are disallowed. California law
 *   does not conform" (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04).
 * Before, Schedule C deducted every expense of such a business, so its federal
 * profit was too low. The owner decided to build the rule (FTB 4197
 * QUESTIONS.md item 8, law audit schedule-ca-F2): Schedule C takes the cost
 * of goods sold and nothing else (lines.ts, section280EBindings.ts), and
 * California gives the expenses back (state/ca/schedule-ca/section280E.ts).
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";

/* True when IRC 280E disallows the business's deductions (facts/kinds/section280E.ts sets it for FTB 3820's business). */
export const deniedBy280E = (business: BusinessFactValue): boolean =>
  business.subjectToSection280E === true;

/*
 * The return's businesses as figured without IRC 280E: the amounts California
 * allows a licensee (R&TC 17209, ca-rtc-2025::sec::s17209::a). The list keeps
 * its order, so a business and its view share an index.
 */
export function withoutSection280E(businesses: readonly BusinessFactValue[]): BusinessFactValue[] {
  return businesses.map((business) =>
    deniedBy280E(business) ? { ...business, subjectToSection280E: false } : business,
  );
}
