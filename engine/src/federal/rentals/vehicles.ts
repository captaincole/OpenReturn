/*
 * A rental's vehicles on Form 4562 Part V. "If you claim any auto expenses
 * (actual or the standard mileage rate), you must complete Part V of Form 4562
 * and attach Form 4562 to your tax return" (irs-1040se-inst-2025::sec::line-6::b02).
 * The rental takes the farm's vehicle answers and Part V rows
 * (facts/kinds/farm.ts vehicleOnOtherForm, federal/4562/partV.ts): Form 4562
 * resolves a copy for it (federal/4562/resolveInfo.ts).
 */

import {
  vehicleOnOtherForm,
  type RentalFactValue,
  type ScopedDepreciation,
} from "../../facts/index.js";
import { withRentalShareOfDepreciation } from "./dwellingUse.js";

/*
 * The rental's vehicles for Part V; undefined with no auto expense. A line 6
 * amount with the vehicles unstated is an empty list, which Part V asks to
 * fill (lines 30–36); a stated empty list is travel with no vehicle.
 */
function vehiclesForPartV(rental: RentalFactValue) {
  if (rental.vehicles !== undefined)
    return rental.vehicles.length > 0 ? rental.vehicles : undefined;
  return (rental.expenses?.autoAndTravel ?? 0) > 0 ? [] : undefined;
}

/*
 * The depreciation answers of the rental's Form 4562 with its vehicles; undefined
 * when it claims no auto expense. With no depreciation answers, line 17 takes
 * the stated line 18 amount, older MACRS as the engine reads it (schedule-e/lines.ts),
 * the rental part of a unit with personal use.
 */
export function withRentalVehicles(rental: RentalFactValue): ScopedDepreciation | undefined {
  const vehicles = vehiclesForPartV(rental);
  if (vehicles === undefined) return rental.depreciation;
  // rentalsOnReturn has given stated answers their rental share already.
  const stated =
    rental.depreciation ??
    withRentalShareOfDepreciation({
      ...rental,
      depreciation: { priorYearMacrs: rental.expenses?.depreciationOrDepletion },
    }).depreciation;
  return {
    ...stated,
    vehiclesOnOtherForm: vehicles.map(vehicleOnOtherForm),
    listedPropertyEvidence: rental.vehicleEvidence ?? stated?.listedPropertyEvidence,
    listedPropertyEvidenceWritten:
      rental.vehicleEvidenceWritten ?? stated?.listedPropertyEvidenceWritten,
  };
}
