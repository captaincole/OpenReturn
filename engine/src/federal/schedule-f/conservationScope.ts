/*
 * Line 12's 25% conservation limit applies to aggregate return-wide gross income
 * derived from farming across all of the taxpayer's farming activities
 * (IRC § 175(b); 26 CFR § 1.175-5(a)(2); irs-1040sf-inst-2025::sec::line-12::b02).
 *
 * When only Schedule F farms are on the return and either a single farm claims
 * conservation or all claiming farms' combined claims fit within 25% of aggregate
 * gross income from farming, each claiming farm takes the aggregate gross farming
 * income as its cap base. When multiple farms' combined claims exceed the shared
 * 25% limit (no rule says how to allocate the cap across copies) or when Form 4835
 * or a Schedule K-1 with gross farming/fishing income is also on the return, line
 * 12 (and lines 33 and 34) report a named gap (matching federal/4835/resolveInfo.ts).
 */

import type { FarmConservationScope, FarmFactValue } from "../../facts/kinds/farm.js";
import { getFarmRentalFacts } from "../../facts/kinds/farmRental.js";
import { atLeast, sum } from "../../money.js";
import { passThroughEntitiesOnReturn } from "../passThrough/items.js";
import { CONSERVATION_LIMIT_RATE } from "./expenses.js";
import { grossIncome, grossIncomeWaits } from "./income.js";
import { farmIncomeGap } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };
type Farm = { key: string; value: FarmFactValue };

export const SHARED_CONSERVATION_LIMIT_GAP =
  "Line 12: the 25% limit is on all gross income from farming across every farming activity on the return (IRC § 175(b); irs-pub-225-2025::sec::assessment-for-depreciable::b07); multiple farms exceeding the shared limit, Form 4835, or K-1 farming income require an allocation or return-wide farming total the engine does not model.";

const conservationClaimOf = (farm: FarmFactValue) =>
  farm.conservation === undefined
    ? 0
    : sum(farm.conservation.expenses, farm.conservation.carryover);

function hasOtherFarmingActivities(facts: ReadonlyArray<FactRow>, joint: boolean): boolean {
  const hasForm4835 = getFarmRentalFacts(facts).some(
    (rental) => joint || (rental.value.owner ?? "taxpayer") !== "spouse",
  );
  if (hasForm4835) return true;
  return passThroughEntitiesOnReturn(facts, joint).entities.some((entity) =>
    entity.items.some((item) => item.type === "gross_farming_fishing_income"),
  );
}

/* Mark claiming farms with the return-wide conservation scope when more than one farming activity is present. */
export function withConservationScope<T extends Farm>(
  farms: T[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): T[] {
  const claimers = farms.filter(({ value }) => conservationClaimOf(value) > 0);
  if (claimers.length === 0) return farms;
  const external = hasOtherFarmingActivities(facts, joint);
  if (!external && farms.length <= 1) return farms;

  let scope: FarmConservationScope;
  if (external) {
    scope = { kind: "gap", reason: SHARED_CONSERVATION_LIMIT_GAP };
  } else {
    const otherGap = farms
      .map(({ value }) => farmIncomeGap(value))
      .find((gap) => gap !== undefined);
    if (otherGap !== undefined) {
      scope = { kind: "gap", reason: otherGap };
    } else if (farms.some(({ value }) => grossIncomeWaits(value))) {
      scope = { kind: "waits" };
    } else {
      const aggregateGrossFromFarming = sum(
        ...farms.map(({ value }) => sum(grossIncome(value), value.conservation?.livestockGains)),
      );
      const limit = atLeast(0, aggregateGrossFromFarming * CONSERVATION_LIMIT_RATE);
      const combinedClaims = sum(...claimers.map(({ value }) => conservationClaimOf(value)));
      scope =
        claimers.length > 1 && combinedClaims > limit
          ? { kind: "gap", reason: SHARED_CONSERVATION_LIMIT_GAP }
          : { kind: "amount", grossFromFarming: aggregateGrossFromFarming };
    }
  }

  return farms.map((farm) =>
    claimers.includes(farm)
      ? { ...farm, value: { ...farm.value, conservationScope: scope } }
      : farm,
  );
}
