/*
 * Schedule A (Form 8936), Clean Vehicle Credit Amount: the 2025 amounts and the
 * arithmetic of one vehicle's schedule. Pure functions with named constants.
 * The step-by-step questions are in steps.ts; Form 8936 totals the results of
 * every schedule (federal/8936/credit.ts), so this folder is the one source of
 * each vehicle's amounts.
 */

import type { CleanVehicleFactValue } from "../../facts/index.js";
import { atLeast, roundDollars, roundToPlaces } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* "Taxpayers cannot claim clean vehicle credits for ... vehicles that they acquired after September 30, 2025" (irs-8936-inst-2025::sec::what-s-new::b01). */
export const LAST_ACQUIRED_DATE = "2025-09-30";
/* Lines 6 and 7: "acquired after 2022" (irs-8936-scha-face-2025::sec::face-part-i). */
export const FIRST_ACQUIRED_DATE = "2023-01-01";
/* Lines 5–7: "placed in service during the tax year". */
export const TAX_YEAR_PREFIX = "2025-";
/* Line 13e: "Is the sales price of the vehicle more than $25,000?" */
export const PREVIOUSLY_OWNED_PRICE_LIMIT = 25_000;
/* IRC § 25E(c)(1)(A): model year must be at least 2 years earlier than the acquisition calendar year. */
export const PREVIOUSLY_OWNED_MIN_AGE_YEARS = 2;
/* Line 15: "Multiply line 14 by 30% (0.30)". */
export const PREVIOUSLY_OWNED_RATE = 0.3;
/* Line 16: "Maximum vehicle credit amount $4,000" (printed on the form). */
export const PREVIOUSLY_OWNED_MAXIMUM = 4_000;
/* Line 22: 15%, or 30% when line 18d is "No" (irs-8936-inst-2025::sec::line-18d::b01). */
export const COMMERCIAL_RATE_WITH_ENGINE = 0.15;
export const COMMERCIAL_RATE_WITHOUT_ENGINE = 0.3;
/* Line 25: $7,500, or $40,000 with a GVWR of 14,000 pounds or more (qualified-commercial-clean-vehicle::b03). */
export const COMMERCIAL_MAXIMUM = 7_500;
export const COMMERCIAL_MAXIMUM_HEAVY = 40_000;
export const HEAVY_VEHICLE_POUNDS = 14_000;
const MONTHS_IN_YEAR = 12;
const PERCENT = 100;
/* Line 10 prints the percentage with at most two decimals (QUESTIONS.md, line 10). */
const PERCENT_PLACES = 2;

/* Form 8936 Part I as Schedule A lines 8c, 8d, 13b and 13c read it. */
export interface MagiAnswers {
  status2025?: FilingStatus;
  /* Form 8936 line 2; undefined while it waits. */
  line2?: number;
  /* Form 8936 line 4 and line 5; undefined while the 2024 answers wait. */
  line4?: number;
  status2024?: FilingStatus;
}

/* How far into Form 8936 Part I the vehicle's questions went: lines 1–2 (8c, 13b), lines 3–5 (8d, 13c). */
export type PartIReach = 0 | 1 | 2;

export type VehicleOutcome =
  | { kind: "new"; line9: number; line10: number; line11: number; line12?: number }
  | { kind: "previously_owned"; line14: number; line15: number; line16: number; line17: number }
  | {
      kind: "commercial";
      line19: number;
      line20?: number;
      line21: number;
      line22: number;
      line23: number;
      line24: number;
      line25: number;
      line26: number;
    }
  /* Line 4b checked: the transferred credit goes back on Schedule 2 line 1b (new) or 1c (previously owned). */
  | { kind: "repay"; schedule2Line: "1b" | "1c"; amount: number }
  /* The schedule stops with no credit and nothing to repay. */
  | { kind: "none"; why: string }
  | { kind: "waits"; on: "line2" | "line4" | "dependent" | "section179" }
  | { kind: "gap"; reason: string };

/* Line 4a: a credit transferred to the dealer at the time of sale (irs-8936-inst-2025::sec::line-4::b01). */
export const transferred = (vehicle: CleanVehicleFactValue) =>
  typeof vehicle.creditTransferredToDealer === "number" && vehicle.creditTransferredToDealer > 0;

/* Lines 5–7: placed in service in 2025 and acquired before October 1, 2025 (after 2022 for lines 6 and 7; model year >= 2 years earlier for line 6). */
export function passesLines5To7(vehicle: CleanVehicleFactValue): boolean {
  const inYear = vehicle.placedInServiceDate.startsWith(TAX_YEAR_PREFIX);
  const early = vehicle.kind !== "new" && vehicle.acquiredDate < FIRST_ACQUIRED_DATE;
  const acquisitionYear = Number(vehicle.acquiredDate.slice(0, 4));
  const tooNewUsed =
    vehicle.kind === "previously_owned" &&
    (!Number.isFinite(acquisitionYear) ||
      vehicle.modelYear > acquisitionYear - PREVIOUSLY_OWNED_MIN_AGE_YEARS);
  return inYear && !early && !tooNewUsed && vehicle.acquiredDate <= LAST_ACQUIRED_DATE;
}

/*
 * Line 10: the percentage, times the months of business use over 12 when the
 * use changed, "if you converted a vehicle to 50% business use for the last 6
 * months of the year, you would enter 25% on line 10" (line-10::b02). Two
 * decimals at most: line 11 multiplies the printed line 10.
 */
export function businessUsePercent(percent: number, months?: number): number {
  const share = months === undefined ? percent : (percent * months) / MONTHS_IN_YEAR;
  return roundToPlaces(share, PERCENT_PLACES);
}

/* Part II and Part III, lines 9–12. Line 12 only when line 10 is not 100% ("If you entered 100% on line 10, stop here"). */
export function newVehicleLines(tentativeCredit: number, percent: number): VehicleOutcome {
  const line9 = roundDollars(tentativeCredit);
  const line11 = roundDollars((line9 * percent) / PERCENT);
  const line12 = percent >= PERCENT ? undefined : line9 - line11;
  return { kind: "new", line9, line10: percent, line11, line12 };
}

/* Part IV, lines 14–17: the smaller of 30% of the sales price and $4,000. */
export function previouslyOwnedLines(salesPrice: number): VehicleOutcome {
  const line14 = roundDollars(salesPrice);
  const line15 = roundDollars(line14 * PREVIOUSLY_OWNED_RATE);
  const line16 = PREVIOUSLY_OWNED_MAXIMUM;
  return { kind: "previously_owned", line14, line15, line16, line17: Math.min(line15, line16) };
}

/* Part V, lines 19–26 (qualified-commercial-clean-vehicle::b01–b03; line-18d::b01; line-20::b01). */
export function commercialLines(inputs: {
  basis: number;
  section179Deduction?: number;
  poweredByGasOrDiesel: boolean;
  incrementalCost: number;
  grossVehicleWeightRating: number;
}): VehicleOutcome {
  const line19 = roundDollars(inputs.basis);
  const line20 =
    inputs.section179Deduction === undefined ? undefined : roundDollars(inputs.section179Deduction);
  const line21 = atLeast(0, line19 - (line20 ?? 0));
  const rate = inputs.poweredByGasOrDiesel
    ? COMMERCIAL_RATE_WITH_ENGINE
    : COMMERCIAL_RATE_WITHOUT_ENGINE;
  const line22 = roundDollars(line21 * rate);
  const line23 = roundDollars(inputs.incrementalCost);
  const line24 = Math.min(line22, line23);
  const heavy = inputs.grossVehicleWeightRating >= HEAVY_VEHICLE_POUNDS;
  const line25 = heavy ? COMMERCIAL_MAXIMUM_HEAVY : COMMERCIAL_MAXIMUM;
  return {
    kind: "commercial",
    line19,
    line20,
    line21,
    line22,
    line23,
    line24,
    line25,
    line26: Math.min(line24, line25),
  };
}
