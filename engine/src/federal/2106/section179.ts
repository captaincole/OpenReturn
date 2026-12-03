/*
 * Line 31's section 179 deduction after the taxpayer's limits. "Your section
 * 179 deduction for the year can't be more than the income from your job and
 * any other active trade or business on your Form 1040" and "If you are
 * claiming a section 179 deduction on other property, or you placed more than
 * $4,000,000 of section 179 property in service during the year, use Form
 * 4562 to figure your section 179 deduction" (irs-2106-inst-2025::sec::line-31::b02).
 * The limits "apply to the taxpayer, and not to each separate business or
 * activity" (irs-4562-inst-2025::sec::line-12::b01), so every 2025 vehicle of
 * every Form 2106 goes into one Part I with the return's Form 4562 activities,
 * through Form 4562's own function (federal/4562/section179.ts).
 */

import {
  businessesOnReturn,
  farmsOnReturn,
  isW2FactKey,
  rentalsOnReturn,
  type DepreciableAsset,
  type EmployeeBusinessExpensesFact,
  type ScopedDepreciation,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { depreciationActivities } from "../4562/resolveInfo.js";
import { section179Applies, section179Figures } from "../4562/section179.js";
import { ALLOCATIONS_DIFFER } from "../4562/summary.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import { MORE_THAN_HALF, tentativeSection179 } from "./depreciation.js";
import { vehicleExpensesDeductible } from "./figure.js";
import { businessUseRatio } from "./vehicle.js";

const PERCENT = 100;
const TAX_YEAR_PREFIX = "2025-";

export const ACROSS_FORM_4562 =
  "The section 179 limits cut the deduction across a Form 2106 vehicle and the return's Form 4562 property: line 31 then takes the vehicle's part of Form 4562 line 12 (irs-2106-inst-2025::sec::line-31::b02), and the engine's Form 4562 Part I does not hold a Form 2106 vehicle.";

/* One 2025 vehicle with a section 179 election, on one fact. */
interface Claim {
  fact: EmployeeBusinessExpensesFact;
  index: number;
  part: { key: string; depreciation: ScopedDepreciation };
}

/* Each fact's vehicles by index; a gap or the answers it waits for apply to every fact with a claim. */
export type VehicleSection179 =
  | { kind: "amounts"; amounts: ReadonlyMap<string, ReadonlyMap<number, number>> }
  | { kind: "gap"; reason: string; factKeys: string[] }
  | { kind: "waits"; keys: string[]; factKeys: string[] };

const NONE: VehicleSection179 = { kind: "amounts", amounts: new Map() };

/*
 * The vehicle as a Form 4562 line 6 asset: its business-use cost and its own
 * election (already the business-use part, held to the line 36 and SUV limits).
 */
function asAsset(
  depreciation: { basis: number },
  placedInService: string,
  businessUse: number,
  elected: number,
): DepreciableAsset {
  return {
    description: "Form 2106 vehicle",
    placedInService,
    cost: depreciation.basis,
    businessUsePercent: businessUse * PERCENT,
    recoveryClass: "5_year",
    method: "200DB",
    convention: "HY",
    section179Elected: elected,
  };
}

/* The 2025 vehicles over 50% business use whose expenses count, each with its own election. */
function claimsOf(
  facts: readonly EmployeeBusinessExpensesFact[],
  classElectedOut: boolean,
): Claim[] {
  return facts.flatMap((fact) =>
    !vehicleExpensesDeductible(fact.value)
      ? []
      : (fact.value.vehicles ?? []).flatMap((vehicle, index): Claim[] => {
          const depreciation = vehicle.depreciation;
          if (vehicle.ownership !== "owned" || vehicle.method !== "actual_expenses") return [];
          if (!depreciation || depreciation.fullyDepreciated) return [];
          if (!vehicle.placedInService.startsWith(TAX_YEAR_PREFIX)) return [];
          const businessUse = businessUseRatio(vehicle);
          if (businessUse <= MORE_THAN_HALF) return [];
          const placedInService = vehicle.placedInService;
          const elected = tentativeSection179({
            depreciation,
            placedInService,
            businessUse,
            classElectedOut,
          });
          if (typeof elected === "string") return [];
          const asset = asAsset(depreciation, placedInService, businessUse, elected);
          const key = `${fact.key}#${index}`;
          const stated = { section179BusinessIncome: fact.value.section179BusinessIncome };
          const allocation = { section179Allocation: depreciation.section179Allocation };
          return [
            {
              fact,
              index,
              part: { key, depreciation: { assets: [asset], ...allocation, ...stated } },
            },
          ];
        }),
  );
}

/*
 * Line 11's income with no other business: the wages (Form 4562 line 11:
 * "include all wages, salaries, tips, and other compensation you earned as an
 * employee"; on a joint return both spouses', irs-4562-inst-2025::sec::line-11::b01).
 * Undefined when the return has another trade or business, whose income the
 * person states.
 */
function wagesOnlyIncome(inputs: ResolverInputs): number | undefined {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const otherBusiness =
    businessesOnReturn(inputs.facts, joint).businesses.length > 0 ||
    farmsOnReturn(inputs.facts, joint).farms.length > 0 ||
    rentalsOnReturn(inputs.facts, joint).properties.length > 0 ||
    inputs.facts.some((row) => row.category === "k1");
  if (otherBusiness) return undefined;
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue)
    .filter((w2) => joint || w2Owner(inputs, w2) === "taxpayer");
  return sum(...w2s.map((w2) => w2.box1));
}

/* The vehicles' parts with line 11's income: the person's stated amount, else the wages when nothing else is a business. */
function withIncome(claims: Claim[], inputs: ResolverInputs): ScopedDepreciation[] {
  const stated = claims.some(
    (claim) => claim.part.depreciation.section179BusinessIncome !== undefined,
  );
  const wages = stated ? undefined : wagesOnlyIncome(inputs);
  return claims.map(({ part }) => ({
    ...part.depreciation,
    section179BusinessIncome: part.depreciation.section179BusinessIncome ?? wages,
  }));
}

const withoutIncome = ({ part }: Claim): ScopedDepreciation => ({
  ...part.depreciation,
  section179BusinessIncome: undefined,
});

/* Each claim's allowed amount, by fact and vehicle index. */
function byFact(claims: Claim[], amountOf: (claim: Claim) => number): VehicleSection179 {
  const amounts = new Map<string, Map<number, number>>();
  for (const claim of claims) {
    const forFact = amounts.get(claim.fact.key) ?? new Map<number, number>();
    forFact.set(claim.index, amountOf(claim));
    amounts.set(claim.fact.key, forFact);
  }
  return { kind: "amounts", amounts };
}

const electionOf = (claim: Claim) => claim.part.depreciation.assets?.[0]?.section179Elected ?? 0;

/*
 * The vehicles' part of the taxpayer's line 12. Each keeps its own election
 * when the part covers them all; one vehicle takes the part; two or more take
 * the amounts the person allocates ("you may allocate your allowable section
 * 179 expense deduction among them", irs-4562-inst-2025::sec::line-12::b01).
 */
function allocate(claims: Claim[], part: number, factKeys: string[]): VehicleSection179 {
  if (part >= sum(...claims.map(electionOf))) return byFact(claims, electionOf);
  if (claims.length === 1 || part === 0) return byFact(claims, () => part);
  const allocations = claims.map((claim) => claim.part.depreciation.section179Allocation);
  if (allocations.includes(undefined)) {
    const keys = claims.filter(
      (claim) => claim.part.depreciation.section179Allocation === undefined,
    );
    return { kind: "waits", keys: [...new Set(keys.map((claim) => claim.fact.key))], factKeys };
  }
  if (sum(...allocations) !== part) return { kind: "gap", reason: ALLOCATIONS_DIFFER, factKeys };
  return byFact(claims, (claim) => claim.part.depreciation.section179Allocation ?? 0);
}

/*
 * The section 179 deduction of every 2025 Form 2106 vehicle: line 12 of one
 * Part I with the return's Form 4562 activities, less the line 12 those
 * activities take on their own Form 4562 (which does not hold the vehicles).
 * When the vehicles' cost lowers the activities' own line 12 (the $4,000,000
 * phase-out), the split is a gap (ACROSS_FORM_4562).
 */
export function vehicleSection179(
  facts: readonly EmployeeBusinessExpensesFact[],
  inputs: ResolverInputs,
  classElectedOut = false,
): VehicleSection179 {
  const claims = claimsOf(facts, classElectedOut).filter((claim) => electionOf(claim) > 0);
  if (claims.length === 0) return NONE;
  const factKeys = [...new Set(claims.map((claim) => claim.fact.key))];
  const others = depreciationActivities(inputs).filter((activity) =>
    section179Applies(activity.depreciation),
  );
  const otherParts = others.map((activity) => activity.depreciation as ScopedDepreciation);
  // With Form 4562 activities that claim section 179, they state line 11's income for the taxpayer.
  const parts = others.length > 0 ? claims.map(withoutIncome) : withIncome(claims, inputs);
  const own = others.length > 0 ? section179Figures(otherParts) : undefined;
  const combined = section179Figures([...otherParts, ...parts]);
  const gap = own?.gap ?? combined.gap;
  if (gap !== undefined) return { kind: "gap", reason: gap, factKeys };
  if (combined.line12 === undefined || (own !== undefined && own.line12 === undefined)) {
    const keys = others.length > 0 ? others.map((activity) => activity.factKey) : factKeys;
    return { kind: "waits", keys, factKeys };
  }
  const part = combined.line12 - (own?.line12 ?? 0);
  if (part < 0) return { kind: "gap", reason: ACROSS_FORM_4562, factKeys };
  return allocate(claims, part, factKeys);
}
