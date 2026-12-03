/*
 * The mid-quarter test on the 2025 vehicles. "If you placed other business
 * property in service in the same year you placed your vehicle in service ...
 * you may not be able to use the chart. See Pub. 946"
 * (irs-2106-inst-2025::sec::line-33::b03): the test adds the depreciable bases
 * of all the property placed in service in the year (usc-26-2025::sec::s168::d-3;
 * cfr-26-2025::sec::s1.168(d)-1::b-4), so every 2025 vehicle of every Form 2106
 * counts, through Form 4562's test (federal/4562/lines.ts midQuarterApplies).
 */

import type { EmployeeBusinessExpensesFact } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { federalAssetFigures, placedIn2025 } from "../4562/assets.js";
import { midQuarterApplies } from "../4562/lines.js";
import { depreciationActivities } from "../4562/resolveInfo.js";
import type { Convention } from "./depreciation.js";
import { vehicleExpensesDeductible } from "./figure.js";
import { businessUseRatio } from "./vehicle.js";

const TAX_YEAR_PREFIX = "2025-";

export const MID_QUARTER_ACROSS_FORMS =
  "A 2025 vehicle and the return's Form 4562 property placed in service in 2025 share one mid-quarter test (irs-2106-inst-2025::sec::line-33::b03); with the vehicles the test gives another convention than Form 4562's own test, which does not see them.";

/* The fact's vehicles placed in service in 2025 and depreciated on Form 2106 (owned, actual expenses, deductible). */
export function depreciatedIn2025(fact: EmployeeBusinessExpensesFact) {
  if (!vehicleExpensesDeductible(fact.value)) return [];
  return (fact.value.vehicles ?? []).flatMap((vehicle, index) => {
    const depreciation = vehicle.depreciation;
    if (vehicle.ownership !== "owned" || vehicle.method !== "actual_expenses") return [];
    if (!depreciation || depreciation.fullyDepreciated) return [];
    if (!vehicle.placedInService.startsWith(TAX_YEAR_PREFIX)) return [];
    return [{ vehicle, index, depreciation }];
  });
}

/*
 * The convention of the 2025 vehicles depreciated on Form 2106 (owned, actual
 * expenses): the basis for the test is the business-use cost less the section
 * 179 deduction (cfr-26-2025::sec::s1.168(d)-1::b-4), with section179 the
 * allowed deduction by fact key and vehicle index. The return's Form 4562
 * property placed in service in 2025 joins the test. Undefined with no such
 * vehicle; a gap when the vehicles change the answer of Form 4562's own test.
 */
export function vehicleConvention(
  facts: readonly EmployeeBusinessExpensesFact[],
  inputs: ResolverInputs,
  section179: (factKey: string, index: number) => number,
): Convention | { gap: string } | undefined {
  const items = facts.flatMap((fact) =>
    depreciatedIn2025(fact).map(({ vehicle, index, depreciation }) => {
      const cost = roundDollars(depreciation.basis * businessUseRatio(vehicle));
      return {
        basis: cost - section179(fact.key, index),
        placedInService: vehicle.placedInService,
      };
    }),
  );
  if (items.length === 0) return undefined;
  const others = depreciationActivities(inputs)
    .flatMap((activity) => activity.depreciation.assets ?? [])
    .filter((asset) => asset.convention !== "MM" && placedIn2025(asset))
    .map((asset) => {
      const figures = federalAssetFigures(asset);
      return { basis: figures.cost - figures.section179, placedInService: asset.placedInService };
    });
  const together = midQuarterApplies([...items, ...others]);
  // Form 4562 runs the test on its own property; the vehicles may not change its answer.
  if (others.length > 0 && midQuarterApplies(others) !== together)
    return { gap: MID_QUARTER_ACROSS_FORMS };
  return together ? "MQ" : "HY";
}
