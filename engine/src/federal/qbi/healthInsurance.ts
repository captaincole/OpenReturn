/*
 * QBI takes off "the self-employment health insurance deduction" of a trade
 * or business (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b15).
 * qbi/lines.ts subtracts a plan's Form 7206 line 14 from its Schedule C or F
 * business, or from the K-1 of its S corporation. Here, the businesses whose
 * deduction the engine cannot know.
 *
 * DECISION (2026-12-24, by the author, qbi-2): line 14 of a more-than-2%
 * shareholder's plan comes off the QBI that the S corporation's section 199A
 * statement gives. Text A, the regulation: "the self-employed health insurance
 * deduction under section 162(l)" is "considered attributable to a trade or
 * business" (cfr-26-2025::sec::s1.199a-3::b-1-vi), with no exception for a
 * shareholder. The IRS answers this question the same way, in a page that is
 * not law (irs.gov, "Tax Cuts and Jobs Act, Provision 11011 Section 199A -
 * Qualified Business Income Deduction FAQs", Q39): "This may result in QBI
 * being reduced at both the entity and the shareholder level." Text B, the same
 * paragraph: only "to the extent that the individual's gross income from the
 * trade or business is taken into account in calculating the allowable
 * deduction". Form 7206 line 11 takes the shareholder's wages, and those are
 * not QBI: "The trade or business of performing services as an employee is not
 * a trade or business for purposes of section 199A", which covers "all wages"
 * (cfr-26-2025::sec::s1.199a-5::d-1), and QBI leaves out "reasonable
 * compensation paid to the taxpayer by any qualified trade or business"
 * (usc-26-2025::sec::s199a::c-4). The corporation's deduction for that
 * compensation already reduces QBI (cfr-26-2025::sec::s1.199a-3::b-2-ii-H).
 *
 * The regulation is ambiguous for this shareholder, and the statute is silent:
 * section 162(l)(5)(A) treats the wages as earned income only "for purposes of
 * this subsection" (usc-26-2025::sec::s162::l-5). The engine follows Text A
 * because of the IRS's answer. The cost: the premiums lower QBI twice, once at
 * the corporation, as wages, and once here. A $6,000 plan lowers it by $12,000.
 */

import { getSelfEmployedHealthPlanFacts, k1FormOfKey } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { resolve7206Info } from "../7206/resolveInfo.js";
import { qbiBusinessKeyOf } from "../7206/results.js";
import type { QbiBusiness } from "./filingInfo.js";

export const S_CORPORATION_PLAN_QBI =
  "A health plan is established under an S corporation, and no Schedule K-1 (Form 1120-S) on the return has the employer EIN of the W-2 that the plan names: the plan's deduction comes off that corporation's QBI, and nothing says which K-1 is the corporation's.";

const PLAN_GAP_QBI = (reason: string) =>
  `The QBI takes off this business's self-employed health insurance deduction, which the engine cannot figure: ${reason}`;

const AMBIGUOUS_K1 =
  "The health plan's W-2 matches more than one Schedule K-1 (Form 1120-S) by EIN and the owners do not identify a single statement to adjust.";

/* A known zero on Form 7206 line 14 needs no K-1. An incomplete plan still waits. */
function plansToMatch(inputs: ResolverInputs) {
  if (getSelfEmployedHealthPlanFacts(inputs.facts).length === 0) return [];
  const plans = resolve7206Info(inputs).form7206Plans ?? [];
  return plans.filter(
    (plan) =>
      plan.kind !== "s_corporation" ||
      plan.gap ||
      plan.missingPremiums ||
      (plan.line11 !== 0 && (plan.premiums.line1 !== 0 || plan.premiums.line2 !== 0)),
  );
}

export function missingHealthPlanOwners(inputs: ResolverInputs): string[] {
  const keys = plansToMatch(inputs).flatMap(
    (plan) => plan.sCorporationK1Conflict?.missingOwners ?? [],
  );
  return [...new Set(keys)];
}

/*
 * A business with a plan whose Form 7206 is a gap; and every S corporation
 * statement next to a plan whose S corporation has no K-1 on the return.
 */
export function withHealthPlanGaps(
  inputs: ResolverInputs,
  businesses: QbiBusiness[],
): QbiBusiness[] {
  const plans = plansToMatch(inputs);
  if (plans.length === 0) return businesses;
  const planWithoutK1 = plans.some(
    (plan) => qbiBusinessKeyOf(plan) === undefined && !plan.sCorporationK1Conflict,
  );
  return businesses.map((business) => {
    if (business.qbiGap) return business;
    const gap = plans.find((plan) => qbiBusinessKeyOf(plan) === business.factKey && plan.gap)?.gap;
    if (gap) return { ...business, qbiGap: PLAN_GAP_QBI(gap) };
    const sCorporation =
      business.kind === "passThrough" && k1FormOfKey(business.factKey) === "1120-S";
    if (!sCorporation) return business;
    if (planWithoutK1) return { ...business, qbiGap: S_CORPORATION_PLAN_QBI };
    const conflict = plans.find((plan) =>
      plan.sCorporationK1Conflict?.keys.includes(business.factKey),
    )?.sCorporationK1Conflict;
    if (!conflict) return business;
    return conflict.missingOwners.length > 0
      ? { ...business, statementQbi: undefined }
      : { ...business, qbiGap: AMBIGUOUS_K1 };
  });
}
