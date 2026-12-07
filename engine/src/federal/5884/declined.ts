/*
 * The decision decisions.scope.must_file_5884 = false takes Form 5884 off the
 * return, and under IRC § 51(j) a taxpayer who elects not to claim the work
 * opportunity credit takes no section 280C(a) wage reduction. Because the
 * facts layer reads no decision, workOpportunityCreditByActivity still lowers
 * Schedule C line 26 and Schedule F line 22 from the employee facts alone.
 * Until the two agree, Form 3800 line 4b (5884/sources.ts) and each affected
 * activity's wage line and downstream totals carry a named conflict gap
 * (matching 3115/declined.ts and 8932/form3800.ts).
 */

import { workOpportunityCreditByActivity } from "../../facts/kinds/workOpportunity.js";
import type { ResolverInputs } from "../../resolverInputs.js";

export const MUST_FILE_5884_KEY = "decisions.scope.must_file_5884";

export const DECISION_CONFLICT_GAP =
  "The decision decisions.scope.must_file_5884 is false, but targeted group employee facts claim the work opportunity credit (IRC § 51(j)) and reduce the business's or farm's wage deduction (IRC § 280C(a); irs-5884-inst-2025::sec::line-2::b01). To elect not to claim the credit, remove the employee facts; to claim it, remove the decision.";

/* Activity keys whose wages were reduced by Form 5884 while the decision keeps Form 5884 off the return; empty otherwise. */
export function declinedWorkOpportunityActivities(
  inputs: ResolverInputs,
  joint: boolean,
): Set<string> {
  if (inputs.decisionByKey.get(MUST_FILE_5884_KEY) !== false) return new Set();
  const byActivity = workOpportunityCreditByActivity(inputs.facts, joint);
  return new Set([...byActivity].filter(([, credit]) => credit > 0).map(([key]) => key));
}

type Activity<V> = { key: string; value: V };

function marking<V extends { wageCreditGap?: string }, T extends Activity<V>>(
  activities: T[],
  inputs: ResolverInputs,
  joint: boolean,
): T[] {
  const declined = declinedWorkOpportunityActivities(inputs, joint);
  if (declined.size === 0) return activities;
  return activities.map((activity) =>
    declined.has(activity.key)
      ? {
          ...activity,
          value: {
            ...activity.value,
            wageCreditGap: activity.value.wageCreditGap ?? DECISION_CONFLICT_GAP,
          },
        }
      : activity,
  );
}

/* Schedule C: line 26 and lines 28 to 31 carry wageCreditGap. */
export function withDeclinedWorkOpportunityBusinesses<
  V extends { wageCreditGap?: string },
  T extends Activity<V>,
>(businesses: T[], inputs: ResolverInputs, joint: boolean): T[] {
  return marking(businesses, inputs, joint);
}

/* Schedule F: line 22 and lines 33 to 34 carry wageCreditGap. */
export function withDeclinedWorkOpportunityFarms<
  V extends { wageCreditGap?: string },
  T extends Activity<V>,
>(farms: T[], inputs: ResolverInputs, joint: boolean): T[] {
  return marking(farms, inputs, joint);
}
