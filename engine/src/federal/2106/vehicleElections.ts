/*
 * The special allowance elections a Form 2106 vehicle placed in service in
 * 2025 makes for the return. A vehicle is 5-year property, so an election out
 * on it covers the 5-year class of Form 4562 too (usc-26-2025::sec::s168::k-7),
 * and the election for 40% instead of 100% is made for the tax year
 * (usc-26-2025::sec::s168::k-10-A). Form 4562's class elections read this
 * (federal/4562/classElections.ts); it reads the facts directly, so the
 * activity scope (facts/kinds/activitiesOnReturn.ts) can import it.
 */

import { getEmployeeBusinessExpensesFacts } from "../../facts/kinds/employeeBusinessExpenses.js";

type FactRow = { key: string; value: unknown; category: string };

const TAX_YEAR_PREFIX = "2025-";

export interface VehicleElections {
  /* A 2025 vehicle elected out of the special allowance: the 5-year class is out. */
  electedOutFiveYear: boolean;
  /* A 2025 vehicle took the election for 40% instead of 100%. */
  elected40Percent: boolean;
}

/* The elections of the owned 2025 vehicles depreciated on the return's Forms 2106 (actual expenses). */
export function vehicleElections(facts: ReadonlyArray<FactRow>): VehicleElections {
  const choices = getEmployeeBusinessExpensesFacts(facts).flatMap((fact) =>
    (fact.value.vehicles ?? [])
      .filter(
        (vehicle) =>
          vehicle.ownership === "owned" &&
          vehicle.method === "actual_expenses" &&
          vehicle.placedInService.startsWith(TAX_YEAR_PREFIX),
      )
      .map((vehicle) => vehicle.depreciation?.specialAllowance),
  );
  return {
    electedOutFiveYear: choices.includes("elected_out"),
    elected40Percent: choices.includes("elected_40_percent"),
  };
}
