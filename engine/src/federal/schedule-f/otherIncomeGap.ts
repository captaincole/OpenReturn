/*
 * Schedule F Part III line 43 amounts from another form that the engine cannot
 * add: a fuel tax credit that an accrual-method farm claims on this year's Form
 * 4136 (federal/4136/receivers.ts). Line 44 adds line 43, line 50 takes line 44,
 * and line 9 takes line 50 (irs-1040sf-face-2025::sec::face-part-i::b01), so
 * lines 44, 50, 9, 12, 33, 34 and downstream forms carry the gap: farmsOnReturn
 * marks the farm with otherIncomeGap.
 */

import type { FarmFactValue } from "../../facts/kinds/farm.js";
import { getFuelTaxActivityFacts } from "../../facts/kinds/fuelTaxCredit.js";

type FactRow = { key: string; value: unknown; category: string };

export const FARM_ACCRUAL_FUEL_CREDIT_GAP =
  "This farm uses the accrual method and claims the fuel tax credit on this year's Form 4136: the credit is income of the year the fuel was used (irs-pub-225-2025::sec::including-the-credit-or::b02), and the engine does not add it to line 43, so line 44, line 50, line 9 and the lines after them are not known.";

/* The farm keys a Form 4136 claim of more than 0 gallons names. */
function fuelCreditFarmKeys(facts: ReadonlyArray<FactRow>): Set<string> {
  const claiming = getFuelTaxActivityFacts(facts).filter(
    (activity) =>
      activity.value.kind === "business" &&
      (activity.value.claims ?? []).some((claim) => claim.gallons > 0),
  );
  return new Set(claiming.flatMap((activity) => activity.value.businessKey ?? []));
}

/* Each accrual-method farm with a Form 4136 claim marked with otherIncomeGap; unchanged otherwise. */
export function withFarmOtherIncomeGap<T extends { key: string; value: FarmFactValue }>(
  farms: T[],
  facts: ReadonlyArray<FactRow>,
): T[] {
  const fuel = fuelCreditFarmKeys(facts);
  if (fuel.size === 0) return farms;
  return farms.map((farm) =>
    fuel.has(farm.key) && farm.value.accountingMethod === "accrual"
      ? { ...farm, value: { ...farm.value, otherIncomeGap: FARM_ACCRUAL_FUEL_CREDIT_GAP } }
      : farm,
  );
}
