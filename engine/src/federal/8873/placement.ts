/*
 * Line 52 on the activity's schedule. "Although the amount on line 52 is an
 * exclusion from income and not a deduction, include it on the 'Other
 * deductions' or 'Other expenses' line of your tax return or schedule. If you
 * are filing Schedule C (Form 1040), enter 'Extraterritorial income exclusion
 * from Form 8873' and the amount on a line in Part V of Schedule C. If you are
 * filing Schedule E (Form 1040), enter 'Form 8873' and the amount on the
 * 'Other' line under Expenses in Part I of Schedule E"
 * (irs-8873-inst-2025::sec::line-52::b01). The facts layer
 * (facts/kinds/activitiesOnReturn.ts) calls this, so it reads only facts.
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import type { RentalFactValue } from "../../facts/kinds/rental.js";
import { sum } from "../../money.js";
import { exclusionsByActivity } from "./figures.js";

type FactRow = { key: string; value: unknown; category: string };

/* The Part V description the instructions give. */
export const SCHEDULE_C_EXCLUSION_DESCRIPTION = "Extraterritorial income exclusion from Form 8873";
/* The Schedule E line 19 description the instructions give. */
export const SCHEDULE_E_EXCLUSION_DESCRIPTION = "Form 8873";

/* Schedule C Part V: one more row, after the stated ones. */
export function withPartVExclusion(value: BusinessFactValue, amount: number): BusinessFactValue {
  const row = { description: SCHEDULE_C_EXCLUSION_DESCRIPTION, amount };
  return { ...value, otherExpenses: [...(value.otherExpenses ?? []), row] };
}

/* Schedule E line 19: added to the stated other expenses, its name added to their list. */
export function withLine19Exclusion(value: RentalFactValue, amount: number): RentalFactValue {
  const stated = value.expenses;
  const statesOther = (stated?.other ?? 0) > 0;
  const otherDescription = !statesOther
    ? SCHEDULE_E_EXCLUSION_DESCRIPTION
    : [stated?.otherDescription, SCHEDULE_E_EXCLUSION_DESCRIPTION].filter(Boolean).join("; ");
  return { ...value, expenses: { ...stated, other: sum(stated?.other, amount), otherDescription } };
}

/* The activities with each Form 8873 exclusion on the schedule of the activity its fact names. */
export function withExtraterritorialExclusions<V>(
  activities: Array<{ key: string; value: V }>,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  onSchedule: (value: V, amount: number) => V,
): Array<{ key: string; value: V }> {
  const byActivity = exclusionsByActivity(facts, joint);
  if (byActivity.size === 0) return activities;
  return activities.map((activity) => {
    const amount = byActivity.get(activity.key);
    return amount === undefined
      ? activity
      : { ...activity, value: onSchedule(activity.value, amount) };
  });
}
