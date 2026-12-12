/*
 * Line 35 of an employee's car: the excess depreciation of a vehicle whose
 * depreciation was taken on Form 2106 (federal/2106/recapture.ts).
 *
 * DECISION (2026-12-11, by the author, 4797-1): where line 35 goes for a car
 * deducted on Form 2106. Text A: "enter the recapture amount as 'other income'
 * on the same form or schedule on which you took the deduction"
 * (irs-4797-inst-2025::sec::line-35::b01); Form 2106 has no line for income.
 * Text B: "You must include any excess depreciation in your gross income ...
 * Use Form 4797 ... to figure and report the excess depreciation in your gross
 * income" (irs-pub-463-2025::sec::car-used-50-or-less-for-business::b07), and
 * Schedule 1 line 8z takes "any taxable income not reported elsewhere on your
 * return or other schedules. List the type and amount of income"
 * (irs-1040-inst-2025::sec::line-8z::b01). The engine
 * follows Text B: the amount goes on Schedule 1 line 8z as "Form 4797". The
 * statute says only that the excess "shall be included in gross income"
 * (usc-26-2025::sec::s280f::b-2). It is not self-employment income: an
 * employee's car is not a trade or business of the employee's own.
 */

import {
  getEmployeeBusinessExpensesFacts,
  section179RecaptureAmount,
  type Section179RecaptureFact,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { employeeVehicleOf } from "../2106/recapture.js";

type FactRow = { key: string; value: unknown; category: string };

/* The Form 2106 fact keys on the return: a recapture for one of their cars has a place to go. */
export function employeeExpensesKeys(facts: ReadonlyArray<FactRow>): string[] {
  return getEmployeeBusinessExpensesFacts(facts).map((fact) => fact.key);
}

/* Whether a recapture is for a car of a Form 2106 fact on the return. */
export function reachesEmployeeVehicle(
  recapture: Section179RecaptureFact,
  expensesKeys: readonly string[],
): boolean {
  const vehicle = employeeVehicleOf(recapture, expensesKeys);
  return vehicle !== undefined && expensesKeys.includes(vehicle.expensesKey);
}

/* Schedule 1 line 8z's "Form 4797" amount: line 35 of each employee's car; undefined with none above 0. */
export function employeeVehicleRecapture(
  recaptures: Section179RecaptureFact[],
  expensesKeys: readonly string[],
): number | undefined {
  const amounts = recaptures
    .filter((each) => reachesEmployeeVehicle(each, expensesKeys))
    .map((each) => section179RecaptureAmount(each.value));
  const total = sum(...amounts);
  return total > 0 ? total : undefined;
}
