/*
 * One property's part of Form 3468 (Parts II to VII) and why its total cannot
 * reach Form 3800, from the property fact alone. Form 4562 reads it for the
 * basis reduction of the property's asset (federal/4562/creditBasis.ts), so it
 * imports no module that reads the return's facts.
 */

import type {
  InvestmentCreditFacility,
  InvestmentCreditPart,
  InvestmentCreditPropertyFact,
} from "../../facts/index.js";
import { energyLines } from "./energy.js";
import {
  INTERCONNECTION_CAPACITY_LIMIT_KW,
  placedIn2025,
  PWA_START,
  totalAcCapacityKw,
} from "./lines.js";
import {
  advancedEnergyLines,
  advancedManufacturingLines,
  cleanElectricityLines,
  coalGasificationLines,
  type PartResult,
} from "./parts.js";
import { rehabilitationLines } from "./rehabilitation.js";

const NOT_THIS_YEAR =
  "Parts II to VI take property placed in service during the tax year (Part I line 5 is not in 2025); the engine does not model qualified progress expenditures.";
const TRANSFER_GAP =
  "A section 6418 transfer is for the credits of Parts III, V and VI (irs-3468-inst-2025::sec::credit-transfers::b01).";
const LESSEE_TRANSFER_GAP =
  "A lessee's credit under a section 48(d) election (line 13) cannot be transferred under section 6418: it is not determined with respect to the lessee (irs-3800-inst-2025::sec::transfer-of-eligible-credits-under-section-6418::b01; 26 CFR 1.6418-2(a)(4)(iii)).";
const ELECTIVE_GAP =
  "An individual makes the elective payment election only for the advanced manufacturing investment credit, Part IV (irs-3468-inst-2025::sec::elective-payment-under-section::b01); sections 48C, 48E and 48 allow it for applicable entities (applicable-entities::b01).";
const FORM_7220_GAP =
  "Claiming the prevailing wage and apprenticeship (PWA) increased credit on Form 3468 Part III (line 8a) or Parts V/VI (line 8b, construction beginning on or after January 29, 2023) requires filing Form 7220 (irs-3468-inst-2025::sec::what-s-new::b01; 26 CFR § 1.45-12(a)), which the engine does not implement.";
const INTERCONNECTION_CAPACITY_GAP =
  "Qualified interconnection property (Part I line 3e) is allowed only for facilities with maximum net output of not greater than 5 MW ac (5,000 kW) (IRC §§ 48(a)(8)(A), 48E(b)(1)(B)).";
const INTERCONNECTION_EXCLUDED_GAP =
  "Qualified interconnection property (Part I line 3e) does not apply to this Part VI energy property type (IRC § 48(a)(8)(B); irs-3468-inst-2025::sec::part-vi-energy-credit-under-section::b06).";

/* Part VI property types excluded from qualified interconnection property (part-vi-energy-credit-under-section::b06). */
function interconnectionExcludedProperty(
  credit: InvestmentCreditPart,
  facility: InvestmentCreditFacility,
): boolean {
  if (credit.part !== "energy") return false;
  const property = credit.investment.property;
  switch (property.section) {
    case "fuel_cell":
      return property.before2008 !== undefined;
    case "geothermal_heat_pump":
    case "biogas":
    case "microgrid_controller":
    case "clean_hydrogen":
      return true;
    case "solar":
      return property.kind === "illumination";
    case "energy_storage":
      return facility.capacity?.storage?.thermal === true;
    default:
      return false;
  }
}

/* The part that figures the property's credit: its lines and total, or waiting for an answer. */
export function partResult(fact: InvestmentCreditPropertyFact): PartResult {
  const { facility, credit, passThroughEin } = fact.value;
  switch (credit.part) {
    case "advanced_coal_gasification":
      return coalGasificationLines(credit.investment);
    case "advanced_energy":
      return advancedEnergyLines(credit.investment, facility, passThroughEin);
    case "advanced_manufacturing":
      return advancedManufacturingLines(credit.investment, facility);
    case "clean_electricity":
      return cleanElectricityLines(credit.investment, facility);
    case "energy":
      return energyLines(credit.investment, facility);
    case "rehabilitation":
      return rehabilitationLines(credit.investment, facility, passThroughEin);
  }
}

/* Why the total cannot reach Form 3800 as figured; undefined when it can. */
export function electionGap(fact: InvestmentCreditPropertyFact): string | undefined {
  const { credit, transfer, electivePayment, facility } = fact.value;
  if (credit.part !== "rehabilitation" && !placedIn2025(facility)) return NOT_THIS_YEAR;
  const transferable = ["advanced_energy", "clean_electricity", "energy"].includes(credit.part);
  if (transfer !== undefined && !transferable) return TRANSFER_GAP;
  if (transfer !== undefined && facility.lessee !== undefined) return LESSEE_TRANSFER_GAP;
  if (electivePayment !== undefined && credit.part !== "advanced_manufacturing")
    return ELECTIVE_GAP;
  const pwaRequires7220 =
    (credit.part === "advanced_energy" && facility.prevailingWage === "yes_48c") ||
    ((credit.part === "clean_electricity" || credit.part === "energy") &&
      facility.prevailingWage === "yes_48_48e" &&
      facility.constructionBegan >= PWA_START);
  if (pwaRequires7220) return FORM_7220_GAP;
  if (
    (credit.part === "clean_electricity" || credit.part === "energy") &&
    facility.interconnectionProperty === true
  ) {
    if (interconnectionExcludedProperty(credit, facility)) return INTERCONNECTION_EXCLUDED_GAP;
    const acKw = totalAcCapacityKw(facility.capacity);
    if (acKw !== undefined && acKw > INTERCONNECTION_CAPACITY_LIMIT_KW) {
      return INTERCONNECTION_CAPACITY_GAP;
    }
  }
  return undefined;
}
