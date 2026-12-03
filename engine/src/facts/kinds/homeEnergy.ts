/* Form 5695 Part II, one fact per invoice. Not modeled: Part I and enabling property (line 25). */

import type { FactsView } from "../../types.js";
import type { TaxFactRow } from "../rows.js";

export const ENERGY_ITEM_KINDS = [
  "insulation", // line 18
  "exterior_door", // line 19
  "window_skylight", // line 20
  "central_air_conditioner", // line 22
  "water_heater", // line 23: natural gas, propane, or oil
  "furnace_boiler", // line 24: natural gas, propane, or oil furnace or hot water boiler
  "home_energy_audit", // line 26
  "heat_pump", // line 29a–b: electric or natural gas
  "heat_pump_water_heater", // line 29c–d
  "biomass_stove_boiler", // line 29e–f
  "enabling_property", // line 25: panelboards, subpanelboards, branch circuits, feeders
] as const;

export type EnergyItemKind = (typeof ENERGY_ITEM_KINDS)[number];

export interface EnergyImprovementItem {
  kind: EnergyItemKind;
  description?: string;
  qmid?: string;
  /* Lines 22–29 include onsite labor; lines 18–20 exclude it. What the taxpayer paid. */
  cost: number;
  /*
   * Joint occupancy (line 32a): the total that the taxpayer and every other
   * occupant paid for the item. Absent: no other occupant paid. Not a spouse on
   * a joint return (irs-5695-inst-2025::sec::section-b-residential-energy-property::b03).
   */
  totalPaidByAllOccupants?: number;
  /*
   * enabling_property, line 25b: the kinds of property it was installed to
   * enable (irs-5695-inst-2025::sec::line-25b::b01, b02: codes A to G).
   */
  enables?: EnergyItemKind[];
  /*
   * A stated answer: the item is related to the construction of the main home
   * (irs-5695-inst-2025::sec::line-17e::b01: "You cannot claim the credit for
   * expenses related to the construction of a new home"). Absent: an existing
   * home. Asked for Section B property when line 17e is Yes (decision 5695-2).
   */
  relatedToHomeConstruction?: boolean;
  /*
   * A stated answer: the share of the item's use that is for nonbusiness
   * (personal) purposes, 0 to 100. "If less than 80% of the use of an item is
   * for nonbusiness purposes, only that portion of the costs that is allocable
   * to the nonbusiness use can be used" (irs-5695-inst-2025::sec::who-can-take-the-credits::b02).
   * Absent: all nonbusiness use. Asked when the return has a home office.
   */
  nonbusinessUsePercent?: number;
}

/* A home's address, as Form 5695 prints it. */
export interface EnergyHomeAddress {
  street: string;
  apt?: string;
  city: string;
  state: string;
  zip: string;
}

export interface EnergyInvoiceFactValue {
  vendorName: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  items: EnergyImprovementItem[];
  /*
   * Line 21c: the home where the invoice's Section B property is installed,
   * when it is not the home on the return. Section A property and audits are
   * always at the main home (lines 17d and 26a).
   */
  home?: EnergyHomeAddress;
  /*
   * Line 32b: the invoice is the taxpayer's share of the costs of a condominium
   * association or a cooperative housing corporation
   * (irs-5695-inst-2025::sec::who-can-take-the-credits::b03); cost is that share.
   */
  condoOrCoopShare?: boolean;
  /*
   * A joint return where the spouses owned and lived apart in separate main
   * homes: the invoice is for the spouse's main home, whose address is `home`
   * (irs-5695-inst-2025::sec::section-b-residential-energy-property::b03). Each
   * main home gets its own copy of Part II and its own limits. Absent: the
   * taxpayer's main home.
   */
  spouseMainHome?: boolean;
}

export const HOME_ENERGY_KEYS = {
  /* Line 17a, and line 26a's main home; line 21a when all Section B property is at this home. */
  mainHomeInUs: "home_energy.main_home_in_us",
  /* Line 17b. */
  originalUser: "home_energy.original_user",
  /*
   * Section A: the taxpayer owned the main home during 2025 (irs-5695-inst-2025::sec::section-a-qualified-energy-efficiency::b01:
   * "installed on or in your main home that you owned during 2025").
   */
  ownsMainHome: "home_energy.owns_main_home",
  /*
   * Line 21a: each home with Section B property is in the United States and
   * used by the taxpayer as a residence. Asked when the main home is not in the
   * United States or an invoice names another home.
   */
  residenceInUs: "home_energy.residence_in_us",
  /* Line 21b: the Section B property was originally placed into service by the taxpayer. */
  placedInServiceByYou: "home_energy.placed_in_service_by_you",
  /*
   * Line 26a: the audit included an inspection of the main home in the United
   * States and a written report prepared by, or under the supervision of, a
   * Qualified Home Energy Auditor (irs-5695-inst-2025::sec::line-26a::b01).
   */
  auditQualifies: "home_energy.audit_qualifies",
  /* Line 17c. */
  lastsFiveYears: "home_energy.lasts_five_years",
  /* Line 17e. */
  newConstruction: "home_energy.new_home_construction",
  /*
   * Line 25a: the enabling property and the property it enables were both
   * installed in 2025, or in 2024 and 2025 and treated as both in 2025
   * (irs-5695-inst-2025::sec::line-24b::b01, b02).
   */
  enablingBothIn2025: "home_energy.enabling_property_both_installed_2025",
} as const;

const HE_CATEGORY = "home_energy";
const HE_KEY_RE = /^vendor\.([^.]+)\.energy_invoice$/;

export function makeEnergyInvoiceFactKey(vendorSlug: string): string {
  return `vendor.${vendorSlug}.energy_invoice`;
}

export function isEnergyInvoiceFactKey(key: string): boolean {
  return HE_KEY_RE.test(key);
}

export function isEnergyInvoiceFact(fact: TaxFactRow): boolean {
  return fact.category === HE_CATEGORY && HE_KEY_RE.test(fact.key);
}

export function getEnergyInvoiceFacts(facts: FactsView): EnergyInvoiceFactValue[] {
  return facts
    .byCategory(HE_CATEGORY)
    .filter(isEnergyInvoiceFact)
    .map((fact) => fact.value as EnergyInvoiceFactValue);
}
