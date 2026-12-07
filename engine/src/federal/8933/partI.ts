/*
 * Part I (Sections 1 to 4) and Part II of a facility's Form 8933, from its
 * facility fact (irs-8933-face-2025::sec::face-part-i::b01 to face-part-ii::b01;
 * irs-8933-inst-2025::sec::line-1::b01 to line-8::b01). Every cell is keyed by
 * its field's short key in catalog.json.
 */

import type { CarbonOxideFacilityFactValue } from "../../facts/index.js";
import { roundToPlaces, wholePart } from "../../money.js";
import { tonsText, usDate, withPrefix, yesNo, type Cells } from "./cells.js";
import { AFTER_2022_FROM, NEW_EQUIPMENT_FROM } from "./rates.js";

const PAGE_1 = "0.line.";
const PAGE_2 = "1.line.";
const PART_II = "2.part2.";

/* The comb boxes of line 4c: 2 digits for the latitude's degrees, 3 for the longitude's, 6 after the point. */
const LATITUDE_DIGITS = 2;
const LONGITUDE_DIGITS = 3;
const COORDINATE_PLACES = 6;

/* "A facility the construction of which began prior to January 29, 2023" gets the increased amount (increased-credit-amount-for-facilities::b02). */
export const PWA_REQUIRED_FROM = "2023-01-29";

/* Line 3's codes (irs-8933-inst-2025::sec::line-3::b01). */
const GEOLOGICAL = "GEO";
const ENHANCED_RECOVERY = "EOR";
const UTILIZATION = "UTZ";

function coordinate(prefix: string, degrees: number, wholeDigits: number): Cells {
  const size = roundToPlaces(Math.abs(degrees), COORDINATE_PLACES);
  const [, decimal] = String(size).split(".");
  return {
    [`${prefix}_sign`]: degrees < 0 ? "-" : "+",
    [`${prefix}_degrees`]: String(wholePart(size)).padStart(wholeDigits, "0"),
    [`${prefix}_decimals`]: (decimal ?? "").padEnd(COORDINATE_PLACES, "0"),
  };
}

/*
 * Line 33: Yes when the facility gets the increased amount: placed in service
 * after 2022 ("Facilities or any equipment installed at a facility and placed
 * in service after 2022 that satisfy certain requirements may claim an
 * increased credit amount", how-to-figure-the-credit::b05), and either its
 * construction began before January 29, 2023, or it meets the prevailing wage
 * and apprenticeship requirements (increased-credit-amount-for-facilities::b02).
 * Undefined while the answer it needs is missing.
 */
export function meetsIncreasedAmount(facility: CarbonOxideFacilityFactValue): boolean | undefined {
  if (facility.placedInService < AFTER_2022_FROM) return false;
  if (facility.constructionBegan < PWA_REQUIRED_FROM) return true;
  return facility.prevailingWageAndApprenticeship;
}

/* The facility waits for the prevailing wage and apprenticeship answer. */
export const waitsForPwa = (facility: CarbonOxideFacilityFactValue) =>
  meetsIncreasedAmount(facility) === undefined;

/* Section 1, lines 1 to 7. */
function sectionOne(facility: CarbonOxideFacilityFactValue): Cells {
  const codes = [
    facility.disposal && GEOLOGICAL,
    facility.injection && ENHANCED_RECOVERY,
    facility.utilization && UTILIZATION,
  ].filter((code): code is string => typeof code === "string");
  const coordinates = facility.coordinates;
  return {
    // Line 1: "If making an EPE or transfer election, enter your pre-filing registration number" (line-1::b01).
    "1_irs_registration_number":
      facility.electivePayment?.registrationNumber ?? facility.transfer?.registrationNumber,
    "2_epa_eggrt_id_numbers": facility.eggrtIds,
    "3_facility_type_entry1": codes[0],
    "3_facility_type_entry2": codes[1],
    "3_facility_type_entry3": codes[2],
    "4a_owner_name": facility.owner?.name,
    "4a_owner_tin": facility.owner?.tin,
    "4b_facility_address": facility.address,
    ...(coordinates && coordinate("4c_latitude", coordinates.latitude, LATITUDE_DIGITS)),
    ...(coordinates && coordinate("4c_longitude", coordinates.longitude, LONGITUDE_DIGITS)),
    "5_date_construction_began": usDate(facility.constructionBegan),
    "6_date_placed_in_service": usDate(facility.placedInService),
    // Line 7 is line 24: both ask the metric tons of carbon oxide captured in the year (QUESTIONS.md).
    "7_total_metric_tons_captured": tonsText(facility.captured.total),
  };
}

/*
 * Section 2, lines 9 to 15. A DAC facility answers lines 9 and 10 and skips to
 * line 16 (the skip is on line 10). Line 9 is No: the qualified facility rule
 * names a DAC facility and an electricity generating facility as separate
 * kinds (irs-8933-inst-2025::sec::how-to-figure-the-credit::b12, b13).
 */
function sectionTwo(facility: CarbonOxideFacilityFactValue): Cells {
  const industrial = facility.industrial;
  if (facility.directAirCapture) {
    return {
      ...yesNo("9_electricity_generating_facility", false),
      ...yesNo("10_direct_air_capture_facility", true),
    };
  }
  if (industrial === undefined) return yesNo("10_direct_air_capture_facility", false);
  const deposits = industrial.undergroundDeposits;
  const exception = deposits?.productionWell ? deposits.commerciallyViableException : undefined;
  return {
    ...yesNo("9_electricity_generating_facility", industrial.electricityGenerating),
    ...yesNo("10_direct_air_capture_facility", false),
    "11_nature_of_facility": industrial.electricityGenerating ? undefined : industrial.nature,
    ...yesNo("12_gas_from_underground_deposits", deposits !== undefined),
    ...yesNo("12a_gas_from_production_well", deposits?.productionWell),
    ...yesNo("12c_attest_commercially_viable_exception", exception),
    ...yesNo(
      "12d_engineer_attestation_attached",
      exception ? deposits?.engineerLetterAttached : undefined,
    ),
    "13_carbon_oxide_emissions": tonsText(industrial.emissions.total),
    "13a_carbon_dioxide_amount": tonsText(industrial.emissions.carbonDioxide),
    "13b_carbon_monoxide_amount": tonsText(industrial.emissions.carbonMonoxide),
    ...yesNo("14_first_year_emissions_annualized", industrial.annualizedEmissions !== undefined),
    "14a_annualized_emissions": tonsText(industrial.annualizedEmissions),
    ...yesNo("15_aggregation_multiple_facilities", industrial.aggregated),
  };
}

/* Section 3, lines 16 to 25. */
function sectionThree(facility: CarbonOxideFacilityFactValue): Cells {
  const placed = facility.placedInService;
  const extra = facility.additionalEquipment;
  const rule = extra?.eightyTwentyRule;
  return {
    ...yesNo("16_carbon_captured_dac_facility", facility.directAirCapture),
    // Line 18: "placed in service on or after February 9, 2018, and before 2023".
    ...yesNo(
      "18_equipment_placed_2018_to_2022",
      placed >= NEW_EQUIPMENT_FROM && placed < AFTER_2022_FROM,
    ),
    ...yesNo("20_owner_of_capture_equipment", facility.ownsEquipment),
    "20a_authority_for_claiming_credit": facility.ownsEquipment
      ? undefined
      : facility.authorityForClaiming,
    "22_carbon_capture_capacity": tonsText(facility.captureCapacity),
    ...yesNo("23_additional_equipment_installed", extra !== undefined),
    ...yesNo("23c_placed_in_service_80_20_rule", rule),
    "23d_i_investment_new_capture_equipment": rule ? extra?.newEquipmentInvestment : undefined,
    "23d_ii_fmv_preexisting_capture_equipment": rule ? extra?.preexistingEquipmentValue : undefined,
    ...yesNo(
      "23e_pipeline_investment_included",
      rule ? extra?.pipelineInvestment !== undefined : undefined,
    ),
    "23f_investment_transportation_pipeline": rule ? extra?.pipelineInvestment : undefined,
    "24_total_carbon_oxide_captured": tonsText(facility.captured.total),
    "24a_carbon_dioxide_amount": tonsText(facility.captured.carbonDioxide),
    "24b_carbon_monoxide_amount": tonsText(facility.captured.carbonMonoxide),
    ...yesNo("25_first_year_emissions_annualized", facility.annualizedCapture !== undefined),
    "25a_annualized_carbon_oxide_emissions": tonsText(facility.annualizedCapture),
  };
}

/* Section 4, lines 26 to 33; line 27 is Yes when the taxpayer files a Schedule E for the facility. */
function sectionFour(facility: CarbonOxideFacilityFactValue, electsForOthers: boolean): Cells {
  return {
    ...yesNo("26_other_parties_contractually_ensuring", facility.contractingParties),
    ...yesNo("27_elect_parties_claim_credit", electsForOthers),
    ...yesNo("28_elect_section_45q_b_3_rates", facility.section45QB3Election),
    ...yesNo("29_applicable_facility_45q_f_6_election", facility.section45QF6Election),
    ...yesNo("30_dispose_secure_geological_storage", facility.disposal !== undefined),
    ...yesNo("31_tertiary_injectant_and_storage", facility.injection !== undefined),
    ...yesNo("32_utilize_section_45q_f_5", facility.utilization !== undefined),
    ...yesNo("33_prevailing_wage_apprenticeship_requirement", meetsIncreasedAmount(facility)),
  };
}

/*
 * Part II, "Check the applicable box(es)": line 1 for a utilization claim (an
 * approved LCA comes first, operator-s-continued-certification::b06), line 2
 * for the owner who captures, line 3 when the taxpayer itself stores, injects
 * or utilizes any or contracts for it (line 26), line 4 with a Schedule E,
 * lines 6 to 8 with each election.
 */
function partII(
  facility: CarbonOxideFacilityFactValue,
  electsForOthers: boolean,
  lcaApproved: boolean,
): Cells {
  const ownUse = [facility.disposal, facility.injection, facility.utilization].some(
    (tons) => tons !== undefined && tons.byYou > 0,
  );
  return {
    "1_lca_approved_by_irs": lcaApproved,
    "2_ensured_capture": true,
    "3_ensured_disposal_or_use": ownUse || facility.contractingParties,
    "4_elected_allow_another_taxpayer": electsForOthers,
    "6_election_section_45q_b_3": facility.section45QB3Election,
    "7_election_section_45q_f_6": facility.section45QF6Election,
    "8_election_section_45q_f_9": facility.section45QF9Election,
  };
}

/* Part I and Part II of a facility's copy. */
export function facilityPartsIAndII(
  facility: CarbonOxideFacilityFactValue,
  electsForOthers: boolean,
  lcaApproved = facility.utilization !== undefined,
): Cells {
  return {
    ...withPrefix(PAGE_1, { ...sectionOne(facility), ...sectionTwo(facility) }),
    ...withPrefix(PAGE_2, { ...sectionThree(facility), ...sectionFour(facility, electsForOthers) }),
    ...withPrefix(PART_II, partII(facility, electsForOthers, lcaApproved)),
  };
}
