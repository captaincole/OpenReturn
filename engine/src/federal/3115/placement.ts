/*
 * Where the 2025 part of each Form 3115 adjustment goes: the schedule of the
 * activity whose method changed. One change fact feeds both the form and the
 * schedule, and the business, farm or rental fact states its other income
 * and expenses without the adjustment, so nothing is counted twice.
 *
 * Schedule C: "Include any net positive section 481(a) adjustments on line 6.
 * If the net section 481(a) adjustment is negative, report it in Part V"
 * (irs-1040sc-inst-2025::sec::line-f::b02).
 *
 * DECISION (2026-11-29, by the author, 3115-1): Schedules F and E name no
 * line for the adjustment. Text A, Schedule C's own rule above, is for
 * Schedule C. Text B, Pub. 946: a negative adjustment "is reported on your
 * business tax returns as 'other expenses'", a positive one "as 'other
 * income'" (irs-pub-946-2025::sec::changing-your-accounting-method::b05).
 * The engine applies Text B to every schedule: Schedule F line 8 (other
 * income; line 43 for the accrual method) and line 32 (other expenses),
 * Schedule E line 19 (other expenses).
 * Schedule E has no other income line, so a positive adjustment of a rental
 * is a gap on the rental's lines, never dropped.
 */

import {
  readAccountingMethodChangeFacts,
  type AdjustmentComponent,
  type MethodChangeHold,
} from "../../facts/kinds/accountingMethodChange.js";
import type { ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import type { RentalFactValue } from "../../facts/kinds/rental.js";
import { sum } from "../../money.js";
import { missingAnswers } from "./answers.js";
import { yearOfChangeAmounts } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

/* The Part V, line 32 or line 19 description of the adjustment. */
export const ADJUSTMENT_DESCRIPTION = "Section 481(a) adjustment (Form 3115)";
export const PRIOR_REMAINING_DESCRIPTION =
  "Section 481(a) adjustment remaining from a prior change (Form 3115 line 27)";

const RENTAL_INCOME_GAP =
  'A positive section 481(a) adjustment (Form 3115) belongs in this rental\'s 2025 income, and Schedule E has no other income line for it (irs-pub-946-2025::sec::changing-your-accounting-method::b05: "other income"); the engine does not place it.';

/*
 * Each activity's 2025 amounts from its changes, by the activity's fact key:
 * the first-year part of line 26 and the line 27 amount, each with its sign.
 * A change that lacks an answer the form asks adds nothing: "the taxpayer
 * must furnish all information requested on the Form 3115"
 * (cfr-26-2025::sec::s1.446-1::e-3-i), and a missing line 27 or line 28 would
 * otherwise place an amount by a default. Form 3115 lists the change as a
 * missing input (resolveInfo.ts), so Cade asks.
 */
export function methodChangeAmountsByActivity(
  facts: ReadonlyArray<FactRow>,
): Map<string, AdjustmentComponent[]> {
  const out = new Map<string, AdjustmentComponent[]>();
  const changes = readAccountingMethodChangeFacts(facts).changes.map((change) => change.value);
  for (const value of changes) {
    if (missingAnswers(value, changes).length > 0) continue;
    const amounts = yearOfChangeAmounts(value);
    if (amounts.kind === "open") continue;
    const entries = [
      { description: ADJUSTMENT_DESCRIPTION, amount: amounts.adjustment },
      { description: PRIOR_REMAINING_DESCRIPTION, amount: amounts.priorRemaining },
    ].filter((entry) => entry.amount !== 0);
    if (entries.length > 0)
      out.set(value.activityKey, [...(out.get(value.activityKey) ?? []), ...entries]);
  }
  return out;
}

/*
 * The activities with a change that lacks an answer. Their receiving lines,
 * and the lines that add them, wait (methodChangeHold): printing the other
 * amounts without the adjustment would state a profit the answers do not give.
 */
export function waitingActivityKeys(facts: ReadonlyArray<FactRow>): Set<string> {
  const changes = readAccountingMethodChangeFacts(facts).changes.map((change) => change.value);
  return new Set(
    changes
      .filter((value) => missingAnswers(value, changes).length > 0)
      .map((value) => value.activityKey),
  );
}

const WAITS: MethodChangeHold = { kind: "waits" };

type WithOtherLines = {
  otherIncome?: number;
  otherExpenses?: Array<{ description: string; amount: number }>;
  methodChangeHold?: MethodChangeHold;
};

/* A business (Schedule C) or a farm (Schedule F): positive amounts to other income, negative ones to other expenses. */
export function withMethodChangeAdjustments<T extends { key: string; value: WithOtherLines }>(
  activities: T[],
  facts: ReadonlyArray<FactRow>,
): T[] {
  const byActivity = methodChangeAmountsByActivity(facts);
  const waiting = waitingActivityKeys(facts);
  if (byActivity.size === 0 && waiting.size === 0) return activities;
  return activities.map((activity) => {
    if (waiting.has(activity.key))
      return { ...activity, value: { ...activity.value, methodChangeHold: WAITS } };
    const entries = byActivity.get(activity.key);
    if (entries === undefined) return activity;
    const income = entries.filter((entry) => entry.amount > 0).map((entry) => entry.amount);
    const expenses = entries
      .filter((entry) => entry.amount < 0)
      .map((entry) => ({ description: entry.description, amount: -entry.amount }));
    const value = { ...activity.value };
    if (income.length > 0) value.otherIncome = sum(activity.value.otherIncome, ...income);
    if (expenses.length > 0)
      value.otherExpenses = [...(activity.value.otherExpenses ?? []), ...expenses];
    return { ...activity, value };
  });
}

/* Schedule E line 19 adds the negative amounts to the stated other expenses, with the description listed beside the stated one. */
function onLine19(value: RentalFactValue, amount: number, description: string): RentalFactValue {
  const stated = value.expenses;
  const statesOther = (stated?.other ?? 0) > 0;
  const otherDescription = !statesOther
    ? description
    : stated?.otherDescription && `${stated.otherDescription}; ${description}`;
  return { ...value, expenses: { ...stated, other: sum(stated?.other, amount), otherDescription } };
}

/* A rental (Schedule E): negative amounts on line 19; a positive one marks the rental's lines as a gap. */
export function withRentalMethodChanges<T extends { key: string; value: RentalFactValue }>(
  properties: T[],
  facts: ReadonlyArray<FactRow>,
): T[] {
  const byActivity = methodChangeAmountsByActivity(facts);
  const waiting = waitingActivityKeys(facts);
  if (byActivity.size === 0 && waiting.size === 0) return properties;
  return properties.map((property) => {
    if (waiting.has(property.key))
      return { ...property, value: { ...property.value, methodChangeHold: WAITS } };
    const entries = byActivity.get(property.key);
    if (entries === undefined) return property;
    if (entries.some((entry) => entry.amount > 0)) {
      const depreciation = {
        ...property.value.depreciation,
        methodChangeGap: RENTAL_INCOME_GAP,
      } satisfies ScopedDepreciation;
      return { ...property, value: { ...property.value, depreciation } };
    }
    const value = entries.reduce(
      (each, entry) => onLine19(each, -entry.amount, entry.description),
      property.value,
    );
    return { ...property, value };
  });
}
