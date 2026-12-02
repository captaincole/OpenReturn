/*
 * Form 5695 Part I, the residential clean energy credit: the lines' arithmetic
 * and the property each line takes. Every rule cites the 2025 form or its
 * instructions (irs-5695-inst-2025).
 */

import type {
  CleanEnergyPropertyFactValue,
  CleanEnergyPropertyKind,
  EnergyHomeAddress,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, wholePart } from "../../money.js";
import type { Form5695FilingInfo } from "./filingInfo.js";

/* Lines 6b and 9: "Multiply ... by 30% (0.30)". */
export const PART_I_RATE = 0.3;

/* Line 5a: "Does the qualified battery storage technology have a capacity of at least 3 kilowatt hours?" */
export const BATTERY_MIN_KWH = 3;

/*
 * Line 10: "If less than 0.5 kW, enter -0-"; "may only be claimed in half kW
 * increments. Multiply the kW capacity by $1,000" (irs-5695-inst-2025::sec::line-10::b01).
 */
export const FUEL_CELL_MIN_KW = 0.5;
export const FUEL_CELL_LIMIT_PER_KW = 1_000;
const HALF_KW_PER_KW = 2;

/*
 * Joint occupancy: "the maximum qualifying costs that can be taken into account
 * by all occupants for qualified fuel cell property costs is $1,667 for each
 * one-half kilowatt of capacity" (residential-clean-energy-credit::b05).
 */
export const JOINT_OCCUPANCY_COST_PER_HALF_KW = 1_667;

/* Line 10's capacity: half kW increments, 0 below 0.5 kW. */
export function claimableKw(capacityKw: number): number {
  if (capacityKw < FUEL_CELL_MIN_KW) return 0;
  return wholePart(capacityKw * HALF_KW_PER_KW) / HALF_KW_PER_KW;
}

/* Line 10's amount: the claimable kW times $1,000. */
export function fuelCellLimit(capacityKw: number): number {
  return claimableKw(capacityKw) * FUEL_CELL_LIMIT_PER_KW;
}

/*
 * Line 8 for one occupant: "the lesser of: 1. The amount you paid, or 2. The
 * maximum qualifying cost of the property multiplied by a fraction. The
 * numerator is the amount you paid and the denominator is the total amount paid
 * by you and all other occupants" (residential-clean-energy-credit::b05, b06).
 * The Ava example: $16,670 x $12,000 / $20,000 = $10,002.
 */
export function fuelCellCostAllocated(
  paid: number,
  capacityKw: number,
  totalPaidByAllOccupants: number | undefined,
): number {
  if (totalPaidByAllOccupants === undefined || totalPaidByAllOccupants <= 0) return paid;
  const halfKwUnits = claimableKw(capacityKw) * HALF_KW_PER_KW;
  const maximum = JOINT_OCCUPANCY_COST_PER_HALF_KW * halfKwUnits;
  return Math.min(paid, roundDollars((maximum * paid) / totalPaidByAllOccupants));
}

/* Lines 6b and 9: 30% of the amount, to the nearest dollar. */
export function thirtyPercent(amount: number): number {
  return roundDollars(amount * PART_I_RATE);
}

/*
 * Residential Clean Energy Credit Limit Worksheet, line 3: line 1 (Form 1040
 * line 18) less line 2 (the credits it lists). "If zero or less, enter -0-"
 * (irs-5695-inst-2025::sec::residential-clean-energy-credit-limit::b02).
 */
export function cleanEnergyLimit(tax: number, creditsBefore: number): number {
  return atLeast(0, tax - creditsBefore);
}

/* Line 16: "If line 15 is less than line 13, subtract line 15 from line 13." */
export function carryforwardTo2026(line13: number, line15: number): number | undefined {
  return line15 < line13 ? line13 - line15 : undefined;
}

/* The property facts of one kind, in the order recorded. */
export function propertyOf(
  info: Form5695FilingInfo,
  kind: CleanEnergyPropertyKind,
): CleanEnergyPropertyFactValue[] {
  return (info.cleanEnergyProperty ?? []).filter((property) => property.kind === kind);
}

/* Lines 1 to 4 and 5b: the total cost, or blank with no such property. */
export function costTotal(property: readonly CleanEnergyPropertyFactValue[]): number | undefined {
  return property.length === 0
    ? undefined
    : roundDollars(sum(...property.map((each) => each.cost)));
}

/* The kinds of lines 1 through 4, in form order. */
export const LINES_1_TO_4: readonly CleanEnergyPropertyKind[] = [
  "solar_electric",
  "solar_water_heating",
  "small_wind",
  "geothermal_heat_pump",
];

/* Line 5a: Yes when a battery has 3 kWh or more; undefined while a capacity is missing. */
export function batteryAnswer(info: Form5695FilingInfo): boolean | undefined {
  const batteries = propertyOf(info, "battery_storage");
  if (batteries.length === 0) return undefined;
  if (batteries.some((battery) => battery.capacityKwh === undefined)) return undefined;
  return batteries.some((battery) => (battery.capacityKwh ?? 0) >= BATTERY_MIN_KWH);
}

/* Line 5b: "If you checked the 'Yes' box, enter the qualified battery technology costs". */
export function qualifiedBatteries(info: Form5695FilingInfo): CleanEnergyPropertyFactValue[] {
  if (batteryAnswer(info) !== true) return [];
  return propertyOf(info, "battery_storage").filter(
    (battery) => (battery.capacityKwh ?? 0) >= BATTERY_MIN_KWH,
  );
}

/* Line 7a: Yes when a fuel cell is at a main home in the United States; undefined while one waits. */
export function fuelCellAnswer(info: Form5695FilingInfo): boolean | undefined {
  const cells = propertyOf(info, "fuel_cell");
  if (cells.length === 0) return undefined;
  if (cells.some((cell) => cell.mainHomeInUs === undefined)) return undefined;
  return cells.some((cell) => cell.mainHomeInUs === true);
}

/* Lines 8 and 10 take the fuel cells at a main home: "If you checked the 'No' box ... Skip lines 7b through 11." */
export function qualifiedFuelCells(info: Form5695FilingInfo): CleanEnergyPropertyFactValue[] {
  if (fuelCellAnswer(info) !== true) return [];
  return propertyOf(info, "fuel_cell").filter((cell) => cell.mainHomeInUs === true);
}

/* True while a qualified fuel cell has no capacity: lines 10 and 11 wait. */
export function fuelCellCapacityWaits(info: Form5695FilingInfo): boolean {
  return qualifiedFuelCells(info).some((cell) => cell.capacityKw === undefined);
}

/* The property of lines 1 through 4 and 5b, the lines the address above line 1 serves. */
export function lines1To5bProperty(info: Form5695FilingInfo): CleanEnergyPropertyFactValue[] {
  return [...LINES_1_TO_4.flatMap((kind) => propertyOf(info, kind)), ...qualifiedBatteries(info)];
}

/* The home a property names, or the home on the return. */
export function homeOf(
  info: Form5695FilingInfo,
  home: EnergyHomeAddress | undefined,
): EnergyHomeAddress | undefined {
  if (home !== undefined) return home;
  if (!info.homeAddressLine1 || !info.homeAddressCity || !info.homeAddressState) return undefined;
  return {
    street: info.homeAddressLine1,
    apt: info.homeAddressApt,
    city: info.homeAddressCity,
    state: info.homeAddressState,
    zip: info.homeAddressZip ?? "",
  };
}

export const sameHome = (left: EnergyHomeAddress, right: EnergyHomeAddress): boolean =>
  left.street === right.street &&
  (left.apt ?? "") === (right.apt ?? "") &&
  left.city === right.city &&
  left.state === right.state &&
  left.zip === right.zip;

/*
 * The address above line 1: "If you made improvements to more than one home,
 * list the complete address of the home with the greatest total cost"
 * (irs-5695-inst-2025::sec::specific-instructions::b01). A tie keeps the first home recorded.
 */
export function partIHome(info: Form5695FilingInfo): EnergyHomeAddress | undefined {
  const totals: Array<{ home: EnergyHomeAddress; cost: number }> = [];
  for (const property of lines1To5bProperty(info)) {
    const home = homeOf(info, property.home);
    if (home === undefined) continue;
    const entry = totals.find((each) => sameHome(each.home, home));
    if (entry) entry.cost += property.cost;
    else totals.push({ home, cost: property.cost });
  }
  const greatest = totals.find((each) => totals.every((other) => other.cost <= each.cost));
  return greatest?.home;
}
