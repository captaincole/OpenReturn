/*
 * Form 5695 Part I, the residential clean energy credit: one fact per piece of
 * property the taxpayer paid for in 2025, and one fact for the credit carried
 * from 2024. No official document prints these amounts, so the taxpayer
 * states them. "You can't claim residential clean energy credits for
 * expenditures made after December 31, 2025" (irs-5695-inst-2025::sec::what-s-new::b01):
 * every 2025 cost counts, so the fact holds no date.
 */

import type { EnergyHomeAddress } from "./homeEnergy.js";

type FactRow = { key: string; value: unknown; category: string };

export const CLEAN_ENERGY_PROPERTY_KINDS = [
  "solar_electric", // line 1
  "solar_water_heating", // line 2
  "small_wind", // line 3
  "geothermal_heat_pump", // line 4
  "battery_storage", // lines 5a and 5b
  "fuel_cell", // lines 7a through 11
] as const;

export type CleanEnergyPropertyKind = (typeof CLEAN_ENERGY_PROPERTY_KINDS)[number];

export interface CleanEnergyPropertyFactValue {
  kind: CleanEnergyPropertyKind;
  description?: string;
  /*
   * What the taxpayer paid, with the labor "properly allocable to the onsite
   * preparation, assembly, or original installation of the property and for
   * piping or wiring to interconnect such property to the home"
   * (irs-5695-inst-2025::sec::specific-instructions::b01). Less a utility
   * subsidy that was not income (who-can-take-the-credits::b03), and only the
   * nonbusiness share when the nonbusiness use is under 80% (::b02).
   */
  cost: number;
  /*
   * The home where the property is installed, when it is not the home on the
   * return. Lines 1 to 5b: "The home doesn't have to be your main home"
   * (residential-clean-energy-credit::b02). A fuel cell: the main home (line 7b).
   */
  home?: EnergyHomeAddress;
  /* battery_storage: the capacity in kilowatt hours; line 5a asks "at least 3". */
  capacityKwh?: number;
  /* fuel_cell: the nameplate capacity in kilowatts (line 10). */
  capacityKw?: number;
  /* fuel_cell, line 7a: installed on or in connection with the main home in the United States. */
  mainHomeInUs?: boolean;
  /*
   * fuel_cell, joint occupancy (line 7c): the total that the taxpayer and every
   * other occupant paid for the property. Absent: no other occupant paid. "These
   * rules don't apply to married individuals filing a joint return"
   * (irs-5695-inst-2025::sec::residential-clean-energy-credit::b06).
   */
  totalPaidByAllOccupants?: number;
}

export interface CleanEnergyPropertyFact {
  key: string;
  value: CleanEnergyPropertyFactValue;
}

const CLEAN_ENERGY_CATEGORY = "home_energy";
const PROPERTY_PREFIX = "home_energy.clean_energy_property.";

/* Line 12: the 2024 Form 5695 line 16, a number. Absent: no carryforward. */
export const CLEAN_ENERGY_CARRYFORWARD_KEY = "home_energy.clean_energy_carryforward_from_2024";

export function makeCleanEnergyPropertyFactKey(slug: string): string {
  return `${PROPERTY_PREFIX}${slug}`;
}

export function isCleanEnergyPropertyFactKey(key: string): boolean {
  return key.startsWith(PROPERTY_PREFIX) && key.length > PROPERTY_PREFIX.length;
}

/* Every property fact, in the order recorded. */
export function getCleanEnergyPropertyFacts(
  facts: ReadonlyArray<FactRow>,
): CleanEnergyPropertyFact[] {
  return facts
    .filter(
      (row) => row.category === CLEAN_ENERGY_CATEGORY && isCleanEnergyPropertyFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CleanEnergyPropertyFactValue }));
}
