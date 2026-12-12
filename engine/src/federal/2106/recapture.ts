/*
 * An employee's car whose business use fell to 50% or less after a year above
 * 50%: "You must include any excess depreciation in your gross income ... Use
 * Form 4797, Sales of Business Property, to figure and report the excess
 * depreciation" (irs-pub-463-2025::sec::car-used-50-or-less-for-business::b07),
 * and "You determine your depreciation for 2025 using 20% (from column (c) of
 * Table 4-1)" (::b07): line 33 takes straight line. The excess depreciation is
 * a stated Form 4797 Part IV fact (section179Recapture.ts) for the vehicle:
 * it names the vehicle (employeeVehicle) or has the key the form asks for.
 * Line 33 waits for it, and Form 4797 carries its line 35 to Schedule 1 line
 * 8z (federal/4797/employeeVehicle.ts).
 */

import {
  makeSection179RecaptureFactKey,
  readSection179RecaptureFacts,
  type EmployeeBusinessExpensesFact,
  type Section179RecaptureFact,
} from "../../facts/index.js";
import { excessDepreciationRecaptured } from "./depreciation.js";
import { businessUseRatio } from "./vehicle.js";

type FactRow = { key: string; value: unknown; category: string };

/* The key Cade records the recapture under: section_179_recapture.<fact slug>-vehicle-<column>. */
export function vehicleRecaptureKey(expensesKey: string, index: number): string {
  const slug = expensesKey.split(".")[1] ?? expensesKey;
  return makeSection179RecaptureFactKey(`${slug}-vehicle-${index + 1}`);
}

/*
 * The Form 2106 vehicle a recapture fact is for: the one its employeeVehicle
 * names, or the one whose key it has (vehicleRecaptureKey, the key the form
 * asks for). Undefined for a recapture of a business or a farm.
 */
export function employeeVehicleOf(
  recapture: Section179RecaptureFact,
  expensesKeys: readonly string[],
): { expensesKey: string; index: number } | undefined {
  const named = recapture.value.employeeVehicle;
  if (named !== undefined) return { expensesKey: named.expensesKey, index: named.vehicle - 1 };
  if (recapture.value.businessId !== undefined || recapture.value.farmId !== undefined) {
    return undefined;
  }
  const pairs = expensesKeys.flatMap((expensesKey) =>
    [0, 1].map((index) => ({ expensesKey, index })),
  );
  return pairs.find((pair) => vehicleRecaptureKey(pair.expensesKey, pair.index) === recapture.key);
}

/* The vehicles (by index) of a Form 2106 fact that a recapture fact is for. */
export function statedRecaptures(
  facts: ReadonlyArray<FactRow>,
  expensesKey: string,
): ReadonlySet<number> {
  const named = readSection179RecaptureFacts(facts).recaptures.flatMap((recapture) => {
    const vehicle = employeeVehicleOf(recapture, [expensesKey]);
    return vehicle?.expensesKey === expensesKey ? [vehicle.index] : [];
  });
  return new Set(named);
}

/* The recapture keys a fact's line 33 waits for: each owned car with excess depreciation and no recapture fact. */
export function recaptureWaits(
  fact: EmployeeBusinessExpensesFact,
  facts: ReadonlyArray<FactRow>,
): string[] {
  const stated = statedRecaptures(facts, fact.key);
  return (fact.value.vehicles ?? []).flatMap((vehicle, index) => {
    const depreciation = vehicle.depreciation;
    const owned = vehicle.ownership === "owned" && vehicle.method === "actual_expenses";
    if (!owned || !depreciation || depreciation.fullyDepreciated || stated.has(index)) return [];
    const recaptured = excessDepreciationRecaptured(
      depreciation,
      vehicle.placedInService,
      businessUseRatio(vehicle),
    );
    return recaptured ? [vehicleRecaptureKey(fact.key, index)] : [];
  });
}
