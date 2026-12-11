/*
 * The limits a loss on line 2 or 10 meets before it goes on Form 4797, when the
 * engine cannot figure them: the at-risk rules (Form 6198) and the passive
 * activity rules (Form 8582) of the activity that used the property. Each is a
 * gap for lines 7 to 18b, never the whole loss.
 */

import { businessesOnReturn, rentalsOnReturn } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import type { PlacedProperty } from "./properties.js";

/* A Part I or Part II row with a loss. */
export const isLossRow = (each: PlacedProperty) =>
  each.part !== "part_iii" && each.row.gainOrLoss < 0;

/* The activities (business.<id>, rental.property.<id>) whose sales have a loss row. */
function losingActivities(placed: PlacedProperty[], activities: Array<string | undefined>) {
  return new Set(
    activities.flatMap((each, index) =>
      each !== undefined && isLossRow(placed[index]) ? [each] : [],
    ),
  );
}

/*
 * A loss on an asset of an activity with some investment not at risk: "If you
 * report a loss on an asset used in an activity for which you are not at risk,
 * in whole or in part, see the Instructions for Form 6198"
 * (irs-4797-inst-2025::sec::special-rules::b01), and "any loss from such
 * activity ... shall be allowed only to the extent of the aggregate amount with
 * respect to which the taxpayer is at risk" (usc-26-2025::sec::s465::a). A
 * Schedule C business's loss goes through Form 6198 (atRiskLimit.ts). For a
 * rental Form 6198 is not modeled (schedule-e/lines.ts rentalAtRiskGap), so a
 * rental's such loss is a gap.
 */
export function atRiskGap(
  inputs: ResolverInputs,
  joint: boolean,
  placed: PlacedProperty[],
  activities: Array<string | undefined>,
): string | undefined {
  const losing = losingActivities(placed, activities);
  if (losing.size === 0) return undefined;
  const notAtRisk = rentalsOnReturn(inputs.facts, joint).properties.filter(
    (each) => losing.has(each.key) && each.value.allInvestmentAtRisk === false,
  );
  if (notAtRisk.length === 0) return undefined;
  return `${notAtRisk.map((each) => each.key).join(", ")}: a loss on line 2 or 10 from a rental with some investment not at risk. Form 6198 decides how much of it is allowed (irs-4797-inst-2025::sec::special-rules::b01), and the engine does not figure Form 6198 for a rental.`;
}

const PASSIVE_BUSINESS_GAP =
  "A Schedule C business the owner did not materially participate in sold property at a loss: its loss goes through Form 8582 first (irs-4797-inst-2025::sec::passive-loss-limitations::b01), and the engine does not put a passive business on Form 8582 (8582/QUESTIONS.md, Proposal C).";

const PASSIVE_RENTAL_GAP =
  "A passive rental sold property at a loss while Form 8582 does not file. A passive activity's loss goes through Form 8582 first (irs-4797-inst-2025::sec::passive-loss-limitations::b01), and anyone with a passive activity deduction files it (irs-8582-inst-2025::sec::who-must-file::b01). The engine files Form 8582 for such a loss (8582/resolveInfo.ts), so here a decision keeps it off the return or its answers are still open, and the loss's limit is not figured.";

/*
 * A loss on an asset of a passive activity that Form 8582 cannot take: a
 * Schedule C business the owner did not materially participate in (whether or
 * not Form 8582 files: Form 8582 has no row for a Schedule C business, whose
 * own loss is a gap on Schedule C line 31 too), or a passive rental while Form
 * 8582 does not file (a decision against it, or its answers still open).
 * "neither (A) the passive activity loss, nor (B) the passive activity credit
 * ... shall be allowed" (usc-26-2025::sec::s469::a). With Form 8582 filing, a
 * passive rental's loss takes its allowed part (passiveLimit.ts).
 */
export function passiveActivityGap(
  inputs: ResolverInputs,
  joint: boolean,
  placed: PlacedProperty[],
  activities: Array<string | undefined>,
  rentals: { passive: Set<string>; form8582Files: boolean },
): string | undefined {
  const losing = losingActivities(placed, activities);
  if (losing.size === 0) return undefined;
  const passiveBusiness = businessesOnReturn(inputs.facts, joint).businesses.some(
    (each) => losing.has(each.key) && each.value.materiallyParticipated === false,
  );
  if (passiveBusiness) return PASSIVE_BUSINESS_GAP;
  if (rentals.form8582Files) return undefined;
  return [...losing].some((each) => rentals.passive.has(each)) ? PASSIVE_RENTAL_GAP : undefined;
}
