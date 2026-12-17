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
 *
 * The decision decisions.scope.must_file_7220 = false is the same conflict
 * for a row that needs a Form 7220 (form7220.ts): an unfiled Form 7220 covers
 * nothing, so the row's increased amount is a gap on Form 7205
 * (7220/creditCheck.ts), and the activity it names is a gap too.
 */

import type { ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import { MUST_FILE_7220_DECISION } from "../../facts/kinds/pwaVerification.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { form7220Inputs } from "../7220/creditCheck.js";
import { buildingDeductionsByActivity } from "./figures.js";

export const MUST_FILE_7205_KEY = "decisions.scope.must_file_7205";

const DECISION_CONFLICT_GAP = (key: string) =>
  `The decision ${MUST_FILE_7205_KEY} is false, but a building fact places a Form 7205 deduction on ${key} and lowers its basis: the taxpayer "must file Form 7205 to claim the deduction" (irs-7205-inst-2025::sec::who-must-file::b01). To not claim the deduction, remove the building fact; to claim it, remove the decision.`;

type WithDepreciation = { key: string; value: { depreciation?: ScopedDepreciation } };

const withGap = <T extends WithDepreciation>(activity: T, gap: string): T => {
  const depreciation = {
    ...activity.value.depreciation,
    section179dGap: gap,
  } satisfies ScopedDepreciation;
  return { ...activity, value: { ...activity.value, depreciation } };
};

/* The activities a building row names, each with the row's Form 7220 gap when the return files no Form 7220. */
function withDeclined7220Gap<T extends WithDepreciation>(
  activities: T[],
  inputs: ResolverInputs,
  joint: boolean,
): T[] {
  if (inputs.decisionByKey.get(MUST_FILE_7220_DECISION) !== false) return activities;
  const pwa = form7220Inputs(inputs.facts, inputs.decisionByKey);
  const byActivity = buildingDeductionsByActivity(inputs.facts, joint, pwa);
  return activities.map((activity) => {
    const gap = byActivity.get(activity.key)?.gap;
    return gap === undefined || activity.value.depreciation?.section179dGap !== undefined
      ? activity
      : withGap(activity, gap);
  });
}

/* The activities with the conflict marked on each one a building fact places a deduction on; unchanged without a decision false. */
export function withDeclinedBuildingGap<T extends WithDepreciation>(
  activities: T[],
  inputs: ResolverInputs,
  joint: boolean,
): T[] {
  if (inputs.decisionByKey.get(MUST_FILE_7205_KEY) !== false)
    return withDeclined7220Gap(activities, inputs, joint);
  const byActivity = buildingDeductionsByActivity(inputs.facts, joint);
  if (byActivity.size === 0) return activities;
  return activities.map((activity) => {
    if (!((byActivity.get(activity.key)?.deduction ?? 0) > 0)) return activity;
    return withGap(activity, DECISION_CONFLICT_GAP(activity.key));
  });
}
