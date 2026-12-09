import {
  businessesOnReturn,
  rentalsOnReturn,
  statedFarmsOnReturn,
  vehicleOnOtherForm,
  type FarmFactValue,
  type RentalFactValue,
} from "../../facts/index.js";
import type { ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { withDeclinedBuildingGap } from "../7205/declined.js";
import { withDeclinedRefuelingGap } from "../8911/declined.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import { withRentalVehicles } from "../rentals/vehicles.js";
import type { Form4562Activity, Form4562FarmActivity, Form4562FilingInfo } from "./filingInfo.js";
import { awaitsAnswers, mustFile4562 } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_4562";

/*
 * The businesses, then the rentals, of this return that have depreciation
 * answers (the business and rental facts' `depreciation`). A spouse's activity
 * is on this return only when filing jointly, as for Schedules C and E.
 */
export function depreciationActivities(inputs: ResolverInputs): Form4562Activity[] {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  // MANUAL EDIT: a Form 7205 or Form 8911 basis cut the decision keeps off the return is a gap (7205/declined.ts, 8911/declined.ts).
  const declined = <T extends { key: string; value: { depreciation?: ScopedDepreciation } }>(
    activities: T[],
  ) => withDeclinedRefuelingGap(withDeclinedBuildingGap(activities, inputs, joint), inputs);
  const businesses = declined(businessesOnReturn(inputs.facts, joint).businesses).flatMap(
    ({ key, value }): Form4562Activity[] =>
      value.depreciation
        ? [
            {
              factKey: key,
              kind: "business",
              business: value,
              name: value.name ?? value.activity,
              depreciation: value.depreciation,
            },
          ]
        : [],
  );
  const rentals = declined(rentalsOnReturn(inputs.facts, joint).properties).flatMap(
    ({ key, value }): Form4562Activity[] =>
      value.depreciation ? [rentalActivity(key, value, value.depreciation)] : [],
  );
  return [...businesses, ...rentals];
}

const rentalActivity = (
  factKey: string,
  rental: RentalFactValue,
  depreciation: ScopedDepreciation,
): Form4562Activity => ({
  factKey,
  kind: "rental",
  rental,
  name: rental.address?.street ?? "Rental property",
  depreciation,
});

/*
 * The activities, each rental that claims an auto expense with its vehicles
 * for Part V (rentals/vehicles.ts): "A deduction for any vehicle reported on a
 * form other than Schedule C" files the form (irs-4562-inst-2025::sec::who-must-file::b01).
 * A rental with no depreciation answers gets a copy of its own.
 */
function withRentalVehicleCopies(
  activities: Form4562Activity[],
  inputs: ResolverInputs,
): Form4562Activity[] {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const rentals = rentalsOnReturn(inputs.facts, joint).properties;
  const withVehicles = activities.map((activity) => {
    if (activity.kind !== "rental") return activity;
    const depreciation = withRentalVehicles(activity.rental);
    return depreciation ? { ...activity, depreciation } : activity;
  });
  const listed = new Set(activities.map((activity) => activity.factKey));
  const added = rentals.flatMap(({ key, value }) => {
    const depreciation = listed.has(key) ? undefined : withRentalVehicles(value);
    return depreciation ? [rentalActivity(key, value, depreciation)] : [];
  });
  return [...withVehicles, ...added];
}

export const FARM_DEPRECIATION_GAP =
  "The farm placed property in service in 2025, claimed a section 179 deduction or prior-year carryover, depreciated a vehicle or other listed property, or began amortization in 2025: its Form 4562 needs the farm's depreciation or amortization answers, which the engine does not take for a farm (Schedule F line 14 / line 32).";

/* Schedule F line 10 has a vehicle deduction: vehicles listed, or actual expenses stated. */
const deductsVehicles = (farm: FarmFactValue) =>
  (farm.vehicles ?? []).length > 0 || (farm.expenses?.carAndTruck ?? 0) > 0;

/*
 * A farm's Form 4562: "A deduction for any vehicle reported on a form other
 * than Schedule C" files it (irs-4562-inst-2025::sec::who-must-file::b01), with
 * Part V for the vehicles. The farm states its depreciation as one amount
 * (Schedule F line 14): with no 2025 property it is MACRS of earlier years,
 * line 17; with 2025 property line 22 is a gap, as Schedule F line 14 is.
 */
function farmDepreciation(farm: FarmFactValue): Form4562FarmActivity["depreciation"] {
  const stated = farm.expenses?.depreciation;
  const newProperty = farm.newDepreciableProperty === true;
  return {
    vehiclesOnOtherForm: (farm.vehicles ?? []).map(vehicleOnOtherForm),
    listedPropertyEvidence: farm.vehicleEvidence,
    listedPropertyEvidenceWritten: farm.vehicleEvidenceWritten,
    ...(newProperty
      ? { statedDepreciationGap: FARM_DEPRECIATION_GAP }
      : { priorYearMacrs: stated }),
  };
}

/* The farms of this return whose Schedule F deducts vehicle expenses. */
export function farmCopies(inputs: ResolverInputs): Form4562FarmActivity[] {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  return statedFarmsOnReturn(inputs.facts, joint)
    .farms.filter(({ value }) => deductsVehicles(value))
    .map(({ key, value }) => ({
      factKey: key,
      kind: "farm",
      farm: value,
      name: value.activity,
      depreciation: farmDepreciation(value),
    }));
}

/*
 * irs-4562-inst-2025::sec::who-must-file::b01: a separate Form 4562 for each
 * business or activity that claims depreciation of property placed in service in
 * 2025, a section 179 deduction, listed property or amortization that begins in
 * 2025 (lines.ts mustFile4562). Older depreciation or amortization alone needs no
 * form; the activity's line takes it directly. An answer the form needs and the
 * activity does not state (whether an asset was acquired after January 19,
 * 2025, an ADS period, the listed property answers, the section 179 business
 * income) asks for its business or rental fact again.
 */
export function resolve4562Info(inputs: ResolverInputs): Form4562FilingInfo {
  const activities = [
    ...withRentalVehicleCopies(depreciationActivities(inputs), inputs).filter((activity) =>
      mustFile4562(activity.depreciation),
    ),
    ...farmCopies(inputs),
  ];
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${activities.length} business, rental or farm with 2025 assets, a section 179 carryover, amortization that begins in 2025, or a farm or rental vehicle deduction`,
        value: activities.length > 0,
        triggeredByFactKeys: activities.map((activity) => activity.factKey),
      },
    ],
  });
  // MANUAL EDIT: every answer the form needs (lines.ts awaitsAnswers), asked again on the activity's fact.
  const separate = filingStatusOf(inputs) === "married_filing_separately";
  const waiting = activities.filter((activity) => awaitsAnswers(activity.depreciation, separate));
  // A Form 3468 or Form 8911 property that names no asset, or whose credit waits, is asked on its own fact (creditBasis.ts).
  const creditKeys = activities.flatMap(
    (activity) => (activity.depreciation as ScopedDepreciation).creditBasis?.waiting ?? [],
  );
  const keys = [...waiting.map((activity) => activity.factKey), ...creditKeys];
  return {
    mustFile: { "form-4562": resolution },
    missingInputs: {
      "form-4562": missingInputs(Object.fromEntries(keys.map((key) => [key, undefined]))),
    },
    form4562Activities: activities,
  };
}
