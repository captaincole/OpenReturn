/*
 * The taxpayer's own business-use clean vehicles (Form 8936 lines 6 and 19,
 * Form 3800 lines 1y and 1aa) and refueling property (Form 8911 line 1, line
 * 1s). A credit "from a passive activity" goes in Form 3800 column (d) and
 * through Form 8582-CR (irs-3800-face-2025::sec::face-part-i::b01; section
 * 469(a), (d)(2)), as a K-1 credit of the same line does. The vehicle or
 * charger fact says whether its business use is in a passive activity
 * (`passive`, `passiveActivity`). The answer is asked only when the return
 * has an activity that can be passive: a Schedule C business or a farm whose
 * owner did not say they materially participated, or a rental property.
 */

import {
  getCleanVehicleFacts,
  getRefuelingPropertyFacts,
  isBusinessFactKey,
  isFarmFactKey,
  isRentalFactKey,
  type PassiveCreditActivity,
} from "../../facts/index.js";

type FactRow = { key: string; value: unknown; category: string };

/* One vehicle or charger with business use, and its passive answer. */
export interface OwnBusinessUse {
  key: string;
  passive?: boolean;
  activity?: PassiveCreditActivity;
}

const participated = (row: FactRow) =>
  (row.value as { materiallyParticipated?: boolean } | undefined)?.materiallyParticipated === true;

/* An activity on the return that can be passive (section 469(c)): a business or farm without material participation, or a rental. */
export function canBePassiveOnReturn(facts: ReadonlyArray<FactRow>): boolean {
  return facts.some(
    (row) =>
      isRentalFactKey(row.key) ||
      ((isBusinessFactKey(row.key) || isFarmFactKey(row.key)) && !participated(row)),
  );
}

/* Every own vehicle and charger with business use: a commercial vehicle, a new vehicle or a charger above 0%. */
export function ownBusinessUses(facts: ReadonlyArray<FactRow>): OwnBusinessUse[] {
  const vehicles = getCleanVehicleFacts(facts)
    .filter(({ value }) =>
      value.kind === "commercial"
        ? true
        : value.kind === "new" && (value.businessUsePercent ?? 0) > 0,
    )
    .map(({ key, value }) => ({ key, passive: value.passive, activity: value.passiveActivity }));
  const chargers = getRefuelingPropertyFacts(facts)
    .filter(
      ({ value }) =>
        value.electOut !== true &&
        value.ownerName === undefined &&
        value.ownerTin === undefined &&
        value.businessUsePercent > 0,
    )
    .map(({ key, value }) => ({ key, passive: value.passive, activity: value.passiveActivity }));
  return [...vehicles, ...chargers];
}

/*
 * The facts asked again: a passive answer missing while the return has an
 * activity that can be passive, or a passive one with no activity.
 */
export function ownBusinessUseAsks(facts: ReadonlyArray<FactRow>): string[] {
  const possible = canBePassiveOnReturn(facts);
  return ownBusinessUses(facts)
    .filter((use) =>
      use.passive === true ? use.activity === undefined : possible && use.passive === undefined,
    )
    .map((use) => use.key);
}

/* The passive ones, for who files Form 8582-CR (8582-cr/resolveInfo.ts). */
export const passiveOwnBusinessUses = (facts: ReadonlyArray<FactRow>): OwnBusinessUse[] =>
  ownBusinessUses(facts).filter((use) => use.passive === true);
