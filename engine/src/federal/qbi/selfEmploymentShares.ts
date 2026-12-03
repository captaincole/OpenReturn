/*
 * Each Schedule C business's and farm's part of its owner's Schedule SE line
 * 13, from the Schedule SE resolver (schedule-se/activityShares.ts). QBI takes
 * off "the deductible part of self-employment tax"
 * (irs-8995-inst-2025::sec::determining-your-qualified-business::b01), each
 * business its part "on a proportionate basis to the gross income received
 * from the trade or business" (cfr-26-2025::sec::s1.199a-3::b-1-vi). A
 * business that is not on its owner's Schedule SE (Form 4361) carries none.
 * A part that cannot be figured is the business's QBI gap.
 */

import type { ResolverInputs } from "../../resolverInputs.js";
import { resolveScheduleSEInfo } from "../schedule-se/resolveInfo.js";
import type { QbiBusiness } from "./filingInfo.js";

export function withSelfEmploymentShares(
  inputs: ResolverInputs,
  businesses: QbiBusiness[],
): QbiBusiness[] {
  const people = resolveScheduleSEInfo(inputs).scheduleSEPeople ?? [];
  const shares = new Map(
    people.flatMap((person) => person.activityShares.map((share) => [share.key, share] as const)),
  );
  return businesses.map((business) => {
    if (business.kind !== "business") return business;
    const share = shares.get(business.factKey);
    if (share === undefined) return { ...business, selfEmploymentShare: 0 };
    return {
      ...business,
      selfEmploymentShare: share.share,
      qbiGap: business.qbiGap ?? share.gap,
    };
  });
}
