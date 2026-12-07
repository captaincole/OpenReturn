/*
 * The decision decisions.scope.must_file_8911 = false (or
 * decisions.scope.must_file_8911_schedule_a = false) takes Form 8911 off the
 * return, so no section 30C credit is claimed. Because the facts layer reads
 * no decision (facts/kinds/depreciationScope.ts), Form 4562's creditBasisScope
 * still lowers the linked asset's depreciable basis (or waits for a link) from
 * the refueling property facts alone. Until the two agree, each affected
 * activity carries a named conflict gap on depreciation.creditBasis.gap (like
 * 7205/declined.ts), so Form 4562 never cuts depreciable basis while Form 8911
 * claims $0 credit. To elect out under IRC § 30C(e)(4) per property, set
 * electOut: true on the refueling property fact.
 */

import type { ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { placedIn2025 } from "../4562/assets.js";
import {
  hasBusinessPart,
  isThirdPartyOwned,
  propertiesClaiming,
  scheduleAOf,
} from "../8911-schedule-a/properties.js";

export const MUST_FILE_8911_KEY = "decisions.scope.must_file_8911";
export const MUST_FILE_8911_SCHEDULE_A_KEY = "decisions.scope.must_file_8911_schedule_a";

const DECISION_CONFLICT_GAP = (decisionKey: string, activityKey: string) =>
  `The decision ${decisionKey} is false, but a refueling property fact lowers the depreciable basis of ${activityKey} (IRC § 30C(e)(1); irs-8911-inst-2025::sec::basis-reduction::b01). To elect not to claim the credit under IRC § 30C(e)(4), set electOut: true on the refueling property fact (or remove it); to claim the credit, remove the decision.`;

type WithDepreciation = { key: string; value: { depreciation?: ScopedDepreciation } };

function declinedDecisionKey(inputs: ResolverInputs): string | undefined {
  if (inputs.decisionByKey.get(MUST_FILE_8911_KEY) === false) return MUST_FILE_8911_KEY;
  if (inputs.decisionByKey.get(MUST_FILE_8911_SCHEDULE_A_KEY) === false)
    return MUST_FILE_8911_SCHEDULE_A_KEY;
  return undefined;
}

/*
 * Marks creditBasis.gap on each activity whose 2025 depreciable basis is
 * reduced (or held waiting) by a claiming refueling property while Form 8911
 * or Schedule A (Form 8911) is declined by decision.
 */
export function withDeclinedRefuelingGap<T extends WithDepreciation>(
  activities: T[],
  inputs: ResolverInputs,
): T[] {
  const decisionKey = declinedDecisionKey(inputs);
  if (decisionKey === undefined) return activities;
  const claiming = propertiesClaiming(inputs.facts).filter((fact) => {
    if (!hasBusinessPart(fact.value) || isThirdPartyOwned(fact.value)) return false;
    if (fact.value.depreciationAsset === "none") return false;
    const sheet = scheduleAOf(fact);
    return sheet.amountsWait || (sheet.lines.line16 ?? 0) > 0;
  });
  if (claiming.length === 0) return activities;
  const refuelingKeys = new Set(claiming.map((fact) => fact.key));
  return activities.map((activity) => {
    const assets2025 = (activity.value.depreciation?.assets ?? []).filter(placedIn2025);
    const existing = activity.value.depreciation?.creditBasis;
    const linkedToActivity = claiming.some((fact) => {
      const link = fact.value.depreciationAsset;
      return (
        link !== undefined &&
        link !== "none" &&
        link.activityKey === activity.key &&
        assets2025.some((asset) => asset.description === link.asset)
      );
    });
    const waitingOnRefueling = (existing?.waiting ?? []).some((key) => refuelingKeys.has(key));
    if (!linkedToActivity && !waitingOnRefueling) return activity;
    const waiting = (existing?.waiting ?? []).filter((key) => !refuelingKeys.has(key));
    const depreciation: ScopedDepreciation = {
      ...activity.value.depreciation,
      creditBasis: {
        waiting,
        gap: existing?.gap ?? DECISION_CONFLICT_GAP(decisionKey, activity.key),
      },
    };
    return { ...activity, value: { ...activity.value, depreciation } };
  });
}
