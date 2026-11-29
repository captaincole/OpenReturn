/*
 * The decision decisions.scope.must_file_7205 = false takes Form 7205 off the
 * return, and a return that does not file the form claims no deduction: the
 * taxpayer "must file Form 7205 to claim the deduction"
 * (irs-7205-inst-2025::sec::who-must-file::b01). But the activities place the
 * deduction and lower the basis from the building facts alone
 * (facts/kinds/activitiesOnReturn.ts reads no decision). Until the two agree,
 * the lines of each activity a building fact names are a gap (the activity's
 * section179dGap), so the return never takes the deduction without the form.
 * Forms 8826, 8908 and 8941 treat the same conflict the same way
 * (8908/form3800.ts).
 */

import type { ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { buildingDeductionsByActivity } from "./figures.js";

export const MUST_FILE_7205_KEY = "decisions.scope.must_file_7205";

const DECISION_CONFLICT_GAP = (key: string) =>
  `The decision ${MUST_FILE_7205_KEY} is false, but a building fact places a Form 7205 deduction on ${key} and lowers its basis: the taxpayer "must file Form 7205 to claim the deduction" (irs-7205-inst-2025::sec::who-must-file::b01). To not claim the deduction, remove the building fact; to claim it, remove the decision.`;

type WithDepreciation = { key: string; value: { depreciation?: ScopedDepreciation } };

/* The activities with the conflict marked on each one a building fact places a deduction on; unchanged without the decision false. */
export function withDeclinedBuildingGap<T extends WithDepreciation>(
  activities: T[],
  inputs: ResolverInputs,
  joint: boolean,
): T[] {
  if (inputs.decisionByKey.get(MUST_FILE_7205_KEY) !== false) return activities;
  const byActivity = buildingDeductionsByActivity(inputs.facts, joint);
  if (byActivity.size === 0) return activities;
  return activities.map((activity) => {
    if (!((byActivity.get(activity.key)?.deduction ?? 0) > 0)) return activity;
    const depreciation = {
      ...activity.value.depreciation,
      section179dGap: DECISION_CONFLICT_GAP(activity.key),
    } satisfies ScopedDepreciation;
    return { ...activity, value: { ...activity.value, depreciation } };
  });
}
