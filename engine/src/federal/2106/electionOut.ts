/*
 * The election out of the special depreciation allowance is made for a class:
 * "If you make this election, it applies to all property in the same class
 * placed in service during the year"
 * (irs-2106-inst-2025::sec::worksheet-for-the-special-depreciation-allowance::b02;
 * usc-26-2025::sec::s168::k-7). A vehicle is 5-year property, so an election
 * out on any 2025 vehicle, or on 5-year property of the return's Form 4562,
 * covers every 2025 vehicle.
 */

import type { EmployeeBusinessExpensesFact } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { placedIn2025 } from "../4562/assets.js";
import { depreciationActivities } from "../4562/resolveInfo.js";

const TAX_YEAR_PREFIX = "2025-";

const vehiclesOf2025 = (facts: readonly EmployeeBusinessExpensesFact[]) =>
  facts.flatMap((fact) =>
    (fact.value.vehicles ?? []).filter((vehicle) =>
      vehicle.placedInService.startsWith(TAX_YEAR_PREFIX),
    ),
  );

/* The taxpayer elected out of the special allowance for 5-year property placed in service in 2025. */
export function fiveYearClassElectedOut(
  facts: readonly EmployeeBusinessExpensesFact[],
  inputs: ResolverInputs,
): boolean {
  const vehicles = vehiclesOf2025(facts);
  if (vehicles.length === 0) return false;
  if (vehicles.some((vehicle) => vehicle.depreciation?.specialAllowance === "elected_out")) {
    return true;
  }
  return depreciationActivities(inputs).some((activity) =>
    (activity.depreciation.assets ?? []).some(
      (asset) =>
        placedIn2025(asset) &&
        asset.recoveryClass === "5_year" &&
        asset.electedOutOfSpecialAllowance === true,
    ),
  );
}
