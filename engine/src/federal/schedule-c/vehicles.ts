/*
 * Schedule C line 9 (car and truck expenses) and the vehicle rules around it:
 * the five-vehicle bar on the standard mileage rate, the evidence that section
 * 274(d) requires, and whether the vehicle's information goes on Part IV or on
 * Form 4562 Part V.
 */

import type { BusinessFactValue, BusinessVehicle } from "../../facts/kinds/business.js";
import { roundDollars, sumOrBlank } from "../../money.js";
import { mustFile4562 } from "../4562/lines.js";

// irs-1040sc-inst-2025::sec::what-s-new::b01: 70 cents per business mile for 2025.
export const STANDARD_MILEAGE_RATE = 0.7;

/* irs-1040sc-inst-2025::sec::line-9::b01: "five or more vehicles simultaneously". */
export const FLEET_SIZE = 5;

export const EVIDENCE_SPLIT_GAP =
  "Some vehicles on actual expenses have evidence to support the deduction (Part IV line 47a) and some do not, and no fact splits expenses.carAndTruck among the vehicles: section 274(d) allows no deduction for a vehicle without it.";

const vehiclesOf = (business: BusinessFactValue) => business.vehicles ?? [];

/*
 * The business could have used five or more vehicles at once and puts one on
 * the standard mileage rate: Cade asks fiveOrMoreVehiclesAtOnce.
 */
const fleetQuestionApplies = (business: BusinessFactValue) =>
  vehiclesOf(business).length >= FLEET_SIZE &&
  vehiclesOf(business).some((vehicle) => vehicle.standardMileageRate);

/*
 * "You must use actual expenses if you used five or more vehicles
 * simultaneously in your business" (irs-1040sc-inst-2025::sec::line-9::b01;
 * irs-pub-463-2025::sec::standard-mileage-rate::b03, ::b04: alternating
 * vehicles is not using them at once). A vehicle recorded at the standard
 * mileage rate then conflicts with the rule: line 9 waits for the vehicles at
 * actual expenses, and the business is asked again. It waits for the answer too.
 */
export const fleetRateNotAllowed = (business: BusinessFactValue) =>
  fleetQuestionApplies(business) && business.fiveOrMoreVehiclesAtOnce !== false;

/*
 * Section 274(d)(4): no deduction "with respect to any listed property"
 * unless the taxpayer substantiates it; a passenger automobile or any other
 * means of transportation is listed property (section 280F(d)(4)). Line 47a
 * "No" (hasEvidence false) is a vehicle with no evidence: its miles, parking
 * and tolls add nothing to line 9.
 */
const supported = (vehicle: BusinessVehicle) => vehicle.hasEvidence !== false;

/*
 * expenses.carAndTruck is the actual expenses of every vehicle on that method:
 * all of it when one of them has evidence, none when none has. A mix is
 * EVIDENCE_SPLIT_GAP. A business that states actual expenses and lists no
 * vehicle keeps them.
 */
function actualExpensesShare(business: BusinessFactValue): "all" | "none" | "split" {
  const actual = vehiclesOf(business).filter((vehicle) => !vehicle.standardMileageRate);
  const withEvidence = actual.filter(supported).length;
  if (actual.length === 0 || withEvidence === actual.length) return "all";
  return withEvidence === 0 ? "none" : "split";
}

/* Why line 9 is a case the engine does not handle; undefined otherwise. */
export function carAndTruckGap(business: BusinessFactValue): string | undefined {
  return actualExpensesShare(business) === "split" ? EVIDENCE_SPLIT_GAP : undefined;
}

/* Line 9 waits or is a gap: lines 28 to 31 wait with it. */
export const carAndTruckHeld = (business: BusinessFactValue) =>
  fleetRateNotAllowed(business) || carAndTruckGap(business) !== undefined;

/*
 * Line 9: actual expenses other than parking and tolls (expenses.carAndTruck),
 * plus every vehicle's parking fees and tolls, plus business miles × the rate for
 * each vehicle on the standard mileage rate. Parking and tolls count on either
 * method: an actual expense (irs-pub-463-2025::sec::actual-car-expenses::b01) and
 * an addition to the mileage amount (irs-1040sc-inst-2025::sec::line-9::b01).
 * A vehicle without evidence adds nothing. Cents are kept until the total.
 * Undefined while line 9 is held (carAndTruckHeld).
 */
export function carAndTruckExpenses(business: BusinessFactValue): number | undefined {
  if (carAndTruckHeld(business)) return undefined;
  const vehicles = vehiclesOf(business).filter(supported);
  const mileage = vehicles
    .filter((vehicle) => vehicle.standardMileageRate)
    .map((vehicle) => vehicle.businessMiles * STANDARD_MILEAGE_RATE);
  const parkingAndTolls = vehicles.map((vehicle) => vehicle.parkingAndTolls);
  const actual =
    actualExpensesShare(business) === "none" ? undefined : business.expenses?.carAndTruck;
  return roundDollars(sumOrBlank(actual, ...mileage, ...parkingAndTolls));
}

/* Vehicles on actual expenses that the taxpayer owns and depreciates in 2025. */
const depreciatedVehicles = (business: BusinessFactValue) =>
  vehiclesOf(business).filter((vehicle) => !vehicle.standardMileageRate && vehicle.depreciated);

/* Form 4562's listed property that can be a vehicle (a type of "other" is not one). */
const listedVehicleAssets = (business: BusinessFactValue) =>
  (business.depreciation?.assets ?? []).filter(
    (asset) => asset.listedProperty === true && asset.listedPropertyType !== "other",
  );

/*
 * A depreciated vehicle is listed property on Form 4562 whatever year it was
 * placed in service (irs-1040sc-inst-2025::sec::line-13::b01: "Depreciation
 * on listed property (defined later), regardless of the date it was placed in
 * service"). Fewer listed vehicle assets than depreciated vehicles: the
 * depreciation answers lack a vehicle, so line 13 waits and the business is
 * asked again.
 */
export const vehicleDepreciationUnlisted = (business: BusinessFactValue) =>
  depreciatedVehicles(business).length > listedVehicleAssets(business).length;

/*
 * The answers the vehicle rules need: whether each vehicle on actual expenses
 * is depreciated, whether five or more were used at once, and a vehicle that
 * conflicts with either.
 */
export function vehicleAnswersOpen(business: BusinessFactValue): boolean {
  const depreciationOpen = vehiclesOf(business).some(
    (vehicle) => !vehicle.standardMileageRate && vehicle.depreciated === undefined,
  );
  return (
    depreciationOpen ||
    fleetRateNotAllowed(business) ||
    vehicleDepreciationUnlisted(business)
  );
}

/*
 * Form 4562 is required for this business (irs-1040sc-inst-2025::sec::line-13::b01:
 * 2025 property, listed property of any year, section 179; the 4562
 * instructions add amortization that begins in 2025), or a vehicle is
 * depreciated. Undefined while a vehicle's depreciation answer is open.
 */
export function form4562Required(business: BusinessFactValue): boolean | undefined {
  const open = vehiclesOf(business).some(
    (vehicle) => !vehicle.standardMileageRate && vehicle.depreciated === undefined,
  );
  if (mustFile4562(business.depreciation) || depreciatedVehicles(business).length > 0) return true;
  return open ? undefined : false;
}
