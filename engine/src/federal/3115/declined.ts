/*
 * The decision decisions.scope.must_file_3115 = false takes Form 3115 off the
 * return, but the activities place the adjustment from the change facts alone
 * (facts/kinds/activitiesOnReturn.ts reads no decision). A change without the
 * form is not a change the engine can figure: "a taxpayer who changes the
 * method of accounting ... shall, before computing his taxable income under
 * the new method, secure the consent of the Secretary"
 * (usc-26-2025::sec::s446::e), and "to secure the Commissioner's consent ...
 * the taxpayer generally must file an application on Form 3115"
 * (cfr-26-2025::sec::s1.446-1::e-3-i). Section 481(a) asks for the adjustment
 * whenever the year is computed "under a method of accounting different from
 * the method under which the taxpayer's taxable income for the preceding
 * taxable year was computed" (usc-26-2025::sec::s481::a). No text says what an
 * activity reports when it changes without the form, so each schedule's
 * receiving line, and the lines that add it, is a named gap; the adjustment
 * leaves the activity's other expenses. Form 7205 treats its declined form
 * the same way (7205/declined.ts).
 */

import {
  readAccountingMethodChangeFacts,
  type MethodChangeHold,
} from "../../facts/kinds/accountingMethodChange.js";
import type { ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { ADJUSTMENT_DESCRIPTION, PRIOR_REMAINING_DESCRIPTION } from "./placement.js";

export const MUST_FILE_3115_KEY = "decisions.scope.must_file_3115";

export const DECLINED_GAP = `A change of accounting method is stated, and Form 3115 does not file (${MUST_FILE_3115_KEY} is false): the section 481(a) adjustment is not placed, and the change needs the IRS's consent on Form 3115 (usc-26-2025::sec::s446::e). To file the change, remove the decision; to keep the present method, remove the change fact.`;

const DECLINED: MethodChangeHold = { kind: "gap", reason: DECLINED_GAP };

const isAdjustmentRow = (row: { description: string }) =>
  row.description === ADJUSTMENT_DESCRIPTION || row.description === PRIOR_REMAINING_DESCRIPTION;

/* The activity keys of the change facts, when the decision keeps Form 3115 off the return; empty otherwise. */
function declinedActivityKeys(inputs: ResolverInputs): Set<string> {
  if (inputs.decisionByKey.get(MUST_FILE_3115_KEY) !== false) return new Set();
  const { changes } = readAccountingMethodChangeFacts(inputs.facts);
  return new Set(changes.map((change) => change.value.activityKey));
}

type Activity<V> = { key: string; value: V };

type WithAdjustmentRows = {
  otherExpenses?: Array<{ description: string; amount: number }>;
  methodChangeHold?: MethodChangeHold;
};

/* Each declined activity changed by `mark`; the others as they are. */
function marking<V, T extends Activity<V>>(
  activities: T[],
  inputs: ResolverInputs,
  mark: (value: V) => V,
): T[] {
  const declined = declinedActivityKeys(inputs);
  if (declined.size === 0) return activities;
  return activities.map((activity) =>
    declined.has(activity.key) ? { ...activity, value: mark(activity.value) } : activity,
  );
}

/* A business or a farm: the adjustment rows leave its other expenses, and the hold makes its receiving lines a gap. */
function withoutAdjustment<V extends WithAdjustmentRows>(value: V): V {
  const rows = value.otherExpenses?.filter((row) => !isAdjustmentRow(row));
  return { ...value, otherExpenses: rows, methodChangeHold: DECLINED };
}

/* Schedule C: line 7 and the lines after it carry otherIncomeGap (schedule-c/otherIncomeGap.ts). */
export function withDeclinedBusinesses<
  V extends WithAdjustmentRows & { otherIncomeGap?: string },
  T extends Activity<V>,
>(businesses: T[], inputs: ResolverInputs): T[] {
  return marking<V, T>(businesses, inputs, (value) => ({
    ...withoutAdjustment(value),
    otherIncomeGap: value.otherIncomeGap ?? DECLINED_GAP,
  }));
}

/* Schedule F: lines 9, 44 and 34 carry the hold (schedule-f/lines.ts farmIncomeGap). */
export function withDeclinedFarms<V extends WithAdjustmentRows, T extends Activity<V>>(
  farms: T[],
  inputs: ResolverInputs,
): T[] {
  return marking<V, T>(farms, inputs, withoutAdjustment);
}

/* Schedule E: line 19 carries the hold; lines 18, 20 and 21 carry methodChangeGap (Form 4562's activity line). */
export function withDeclinedRentals<
  V extends { methodChangeHold?: MethodChangeHold; depreciation?: ScopedDepreciation },
  T extends Activity<V>,
>(rentals: T[], inputs: ResolverInputs): T[] {
  return marking<V, T>(rentals, inputs, (value) => ({
    ...value,
    methodChangeHold: DECLINED,
    depreciation: { ...value.depreciation, methodChangeGap: DECLINED_GAP },
  }));
}
