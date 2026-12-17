/*
 * The copies of Form 8835 a return files: one for each facility, "a separate
 * Form 8835 ... at each qualified facility"
 * (irs-8835-inst-2025::sec::general-instructions::b01), then the separate
 * form for credits from pass-through entities (line-14::b01). Each copy is a
 * set of cells keyed by the catalog field after "form-8835.", so Form 3800 and
 * the bindings read the same figures.
 */

import {
  getCleanEnergyPropertyFacts,
  getInvestmentCreditPropertyFacts,
  getRenewableElectricityFacilityFacts,
  type EnergyHomeAddress,
  type InvestmentCreditPropertyFactValue,
  type RenewableElectricityFacilityFact,
  type RenewableElectricityFacilityFactValue,
  type RenewableResource,
} from "../../facts/index.js";
import { text, type ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { isGap, type Cell } from "../3800/cells.js";
import type { Form7220Inputs } from "../7220/creditCheck.js";
import {
  addressWords,
  BOTH_PRODUCTION_CREDITS_GAP,
  renewableFacilityOnForm7211,
  sameAddressPair,
  sameCoordinates,
  sameRegistrationNumbers,
} from "../electricityFacilities.js";
import { form7220CheckOf, form8835PwaInputs, withIncreaseGap } from "./form7220.js";
import {
  belowLivestockWasteCapacity,
  eligibilityGap,
  fourYearPeriodIn2025,
  isBiomass,
  isWind,
  placedInServiceAfter2021,
  productionLines,
  splitByFourYears,
  type Lines,
} from "./lines.js";
import {
  domesticContentApplies,
  increasedCredit,
  line8AnswerMissing,
  partILines,
  PASS_THROUGH_TYPE,
  qualifiesDomesticContent,
  qualifiesEnergyCommunity,
} from "./partI.js";
import { passThroughCreditOf } from "./passThroughCredits.js";

/* Line 15 of a facility, and its parts for Form 3800 lines 4e (the first 4 years) and 1f (later). */
export interface FacilityCredit {
  total: number | Unsupported;
  firstFourYears?: number | Unsupported;
  later?: number | Unsupported;
}

export interface Form8835Copy {
  /* The facility fact, or PASS_THROUGH_COPY for the separate form. */
  key: string;
  cells: Lines;
  /* An answer the copy reads is missing: the fact is listed in missingInputs. */
  waiting: boolean;
  /* A facility's credit; undefined for the pass-through copy and while waiting. */
  credit?: FacilityCredit;
  /* What a waiting copy asks for: the Form 7220 fact it needs (form7220.ts); absent: the facility fact. */
  missing?: string[];
}

export const PASS_THROUGH_COPY = "pass_through";

/* Part II line 1 row of each resource: "<row>_kwh_col_a" and "<row>_credit_col_c". */
const LINE_1_ROWS: Readonly<Record<RenewableResource, string>> = {
  wind: "1a_wind",
  closed_loop_biomass: "1b_closed_loop_biomass",
  geothermal: "1c_geothermal",
  solar: "1d_solar",
  offshore_wind: "1e_offshore_wind_facility",
  open_loop_biomass: "1f_open_loop_biomass",
  landfill_gas: "1g_landfill_gas",
  trash: "1h_trash",
  hydropower: "1i_hydropower",
  marine_hydrokinetic: "1j_marine_hydrokinetic",
};

/* The catalog field of each Part II line after line 1. */
const PART_II_FIELDS: Readonly<Record<string, string>> = {
  "2": "1.part2.2_total_column_c",
  "3": "1.part2.3_phaseout_adjustment",
  "4": "1.part2.4_credit_before_reduction",
  "5a": "1.part2.5a_tax_exempt_bond_ratio",
  "5b": "1.part2.5b_line4_times_line5a",
  "5c": "1.part2.5c_line4_times_15_percent",
  "5d": "1.part2.5d_smaller_of_5b_5c",
  "6": "1.part2.6_line4_less_line5d",
  "7a": "1.part2.7a_wind_began_2017",
  "7b": "1.part2.7b_line7a_times_20_percent",
  "7c": "1.part2.7c_wind_began_2018_2020_2021",
  "7d": "1.part2.7d_line7c_times_40_percent",
  "7e": "1.part2.7e_wind_began_2019",
  "7f": "1.part2.7f_line7e_times_60_percent",
  "7g": "1.part2.7g_add_7b_7d_7f",
  "8": "1.part2.8_line6_less_line7g",
  "9": "1.part2.9_increased_credit_amount",
  "10": "1.part2.10_domestic_content_bonus",
  "11": "1.part2.11_energy_community_bonus",
  "12": "1.part2.12_add_lines_9_10_11",
  "13": "1.part2.13_elective_payment_adjusted_credit",
};
export const LINE_14_FIELD = "2.part2.14_credit_from_pass_through_entities";
export const LINE_15_FIELD = "2.part2.15_add_lines_13_14";

const SAME_FACILITY_GAP =
  'A Form 3468 property on this return is a qualified investment credit facility (the section 48(a)(5) election), and the facts do not show it is another facility: an elected facility is one "for which no credit has been allowed under section 45" (irs-8835-inst-2025::sec::election-to-treat-a-qualified-facility-as-energy::b01; usc-26-2025::sec::s48::a-5-B).';
const SECTION_48_SOLAR_GEOTHERMAL_GAP =
  "A Form 3468 Part VI geothermal or solar energy property on this return matches or cannot be distinguished by location from this facility: under IRC section 45(d)(4), a qualified geothermal or solar energy facility does not include any property described in section 48(a)(3) whose basis is taken into account for the section 48 energy credit (irs-8835-inst-2025::sec::qualified-facilities::b02, ::b03; usc-26-2025::sec::s45::d-4).";
const SECTION_48_BIOGAS_GAP =
  "A facility that produces electricity from gas produced by qualified biogas property (section 48(c)(7)) for which a section 48 credit is allowed for the tax year or any prior tax year is not a qualified facility under IRC section 45(e)(12) (irs-8835-inst-2025::sec::qualified-facilities::b04; usc-26-2025::sec::s45::e-12): state usesSection48Biogas false only if this facility does not use gas from section 48(c)(7) biogas property.";
const SMALL_WIND_CREDIT_GAP =
  "A Form 5695 residential clean energy small wind property (section 25D(d)(4)) on this return matches or cannot be distinguished by address from this wind facility: under IRC section 45(d)(1), a qualified wind facility does not include any facility for which a qualified small wind energy property expenditure is used in determining the residential clean energy credit (irs-8835-inst-2025::sec::qualified-facilities::b01; usc-26-2025::sec::s45::d-1).";
const NON_OWNER_FILER_GAP =
  "Part I line 2b names an owner other than the filer: generally only the facility owner may claim the section 45 credit (IRC sections 45(d)(1)-(11)), and a lessee or operator is eligible only for an open-loop biomass facility (section 45(d)(3)(C)) or a closed-loop biomass facility modified to co-fire with coal, other biomass, or both (section 45(d)(2)(A)(ii), (d)(2)(C); irs-8835-inst-2025::sec::who-can-take-the-credit::b01). State closedLoopBiomassCofiring true for a co-firing closed-loop biomass lessee/operator, or ownerIsDisregardedEntity true if the filer is the tax owner.";

const GAS_CAPABLE_RESOURCES: ReadonlySet<RenewableResource> = new Set([
  "landfill_gas",
  "open_loop_biomass",
  "closed_loop_biomass",
  "trash",
]);

const withPrefix = (prefix: string, lines: Lines): Lines =>
  Object.fromEntries(
    Object.entries(lines)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [`${prefix}${key}`, value]),
  );

/* An answer the facility's lines read is missing (Part I lines 6, 8 to 10, livestock waste floor, or the 4-year split). */
export function facilityAnswersMissing(value: RenewableElectricityFacilityFactValue): boolean {
  if (isBiomass(value.resource) && value.biomassExpansion === undefined) return true;
  if (
    value.resource === "open_loop_biomass" &&
    belowLivestockWasteCapacity(value.capacity) &&
    value.agriculturalLivestockWasteNutrients === undefined
  ) {
    return true;
  }
  if (line8AnswerMissing(value)) return true;
  if (domesticContentApplies(value) && value.domesticContent === undefined) return true;
  const after2021 = placedInServiceAfter2021(value.placedInService);
  if (after2021 && value.energyCommunity === undefined) return true;
  const split = fourYearPeriodIn2025(value.placedInService) === "split";
  return split && value.kilowattHoursSoldInFirstFourYears === undefined;
}

/*
 * True when a Form 3468 property matches this facility by normalized address,
 * 6-decimal-rounded coordinates, or registration number (OR-semantics), or
 * when neither location pair exists to prove them distinct.
 */
function matchesOrUndistinguishedForm3468(
  value: RenewableElectricityFacilityFactValue,
  property: InvestmentCreditPropertyFactValue,
): boolean {
  const { facility } = property;
  const sameReg = sameRegistrationNumbers(
    [value.transfer?.registrationNumber],
    [
      facility.registrationNumber,
      property.transfer?.registrationNumber,
      property.electivePayment?.registrationNumber,
    ],
  );
  const sameAddress = sameAddressPair(value.address, facility.address);
  const sameCoords = sameCoordinates(value.coordinates, facility.coordinates);
  if (sameReg || sameAddress === true || sameCoords === true) return true;
  if (sameAddress === false || sameCoords === false) return false;
  return true;
}

/* Form 3468 Part VI conflicts: section 48(a)(5), section 48(a)(3) solar/geothermal, and section 48(c)(7) biogas. */
function form3468ConflictGap(
  inputs: ResolverInputs,
  value: RenewableElectricityFacilityFactValue,
): string | undefined {
  if (value.usesSection48Biogas === true) return SECTION_48_BIOGAS_GAP;
  const properties = getInvestmentCreditPropertyFacts(inputs.facts).map((fact) => fact.value);
  const energyProperties = properties.filter((property) => property.credit.part === "energy");
  const elected = energyProperties.some(
    (property) =>
      property.credit.part === "energy" &&
      property.credit.investment.property.section === "investment_credit_facility" &&
      matchesOrUndistinguishedForm3468(value, property),
  );
  if (elected) return SAME_FACILITY_GAP;

  if (value.resource === "geothermal" || value.resource === "solar") {
    const sameSolarOrGeo = energyProperties.some((property) => {
      if (property.credit.part !== "energy") return false;
      const section = property.credit.investment.property.section;
      return (
        (section === "geothermal" || section === "solar") &&
        matchesOrUndistinguishedForm3468(value, property)
      );
    });
    if (sameSolarOrGeo) return SECTION_48_SOLAR_GEOTHERMAL_GAP;
  }

  if (GAS_CAPABLE_RESOURCES.has(value.resource) && value.usesSection48Biogas !== false) {
    const hasBiogas = energyProperties.some(
      (property) =>
        property.credit.part === "energy" &&
        property.credit.investment.property.section === "biogas",
    );
    if (hasBiogas) return SECTION_48_BIOGAS_GAP;
  }
  return undefined;
}

function returnHomeAddress(inputs: ResolverInputs): EnergyHomeAddress | undefined {
  const street = text(inputs, "identity.address.street");
  if (street === undefined) return undefined;
  return {
    street,
    apt: text(inputs, "identity.address.apt"),
    city: text(inputs, "identity.address.city") ?? "",
    state: text(inputs, "identity.address.state") ?? "",
    zip: text(inputs, "identity.address.zip") ?? "",
  };
}

function sameAddressOrUnknown(
  facilityAddress: string | undefined,
  home: EnergyHomeAddress | undefined,
): boolean {
  if (facilityAddress === undefined || home === undefined) return true;
  const facilityNorm = addressWords(facilityAddress);
  if (facilityNorm === "") return true;
  const candidates = [
    addressWords(
      [home.street, home.apt, home.city, home.state, home.zip].filter(Boolean).join(" "),
    ),
    addressWords([home.street, home.apt, home.city, home.state].filter(Boolean).join(" ")),
    addressWords([home.street, home.apt].filter(Boolean).join(" ")),
  ].filter(Boolean);
  if (candidates.length === 0) return true;
  return candidates.includes(facilityNorm);
}

/* IRC section 45(d)(1): a wind facility excludes any facility with a Form 5695 small_wind credit. */
function smallWindConflictGap(
  inputs: ResolverInputs,
  value: RenewableElectricityFacilityFactValue,
): string | undefined {
  if (!isWind(value.resource)) return undefined;
  const defaultHome = returnHomeAddress(inputs);
  const smallWind = getCleanEnergyPropertyFacts(inputs.facts).filter(
    ({ value: property }) => property.kind === "small_wind" && property.cost > 0,
  );
  const conflict = smallWind.some(({ value: property }) =>
    sameAddressOrUnknown(value.address, property.home ?? defaultHome),
  );
  return conflict ? SMALL_WIND_CREDIT_GAP : undefined;
}

/* IRC sections 45(d)(1)-(11), (d)(2)(C), (d)(3)(C): non-owner eligibility on Part I line 2b. */
function nonOwnerGap(value: RenewableElectricityFacilityFactValue): string | undefined {
  if (value.owner === undefined || value.ownerIsDisregardedEntity === true) return undefined;
  if (value.resource === "open_loop_biomass") return undefined;
  if (value.resource === "closed_loop_biomass" && value.closedLoopBiomassCofiring === true) {
    return undefined;
  }
  return NON_OWNER_FILER_GAP;
}

/* Line 15's parts by the 4-year period; a gap goes on the line the period names. */
export function facilityCreditOf(
  value: RenewableElectricityFacilityFactValue,
  total: number | Unsupported,
): FacilityCredit {
  const period = fourYearPeriodIn2025(value.placedInService);
  if (period === "after") return { total, later: total };
  if (period === "inside" || isGap(total)) return { total, firstFourYears: total };
  const inFirst = value.kilowattHoursSoldInFirstFourYears ?? 0;
  const parts = splitByFourYears(total, value.kilowattHoursSold, inFirst);
  return { total, firstFourYears: parts.firstFourYears, later: parts.after };
}

/* Part II cells of a facility whose lines are figured, or every line a gap. */
function partIICells(value: RenewableElectricityFacilityFactValue, lines: Lines): Lines {
  const row = LINE_1_ROWS[value.resource];
  const cells: Lines = {
    [`1.part2.${row}_kwh_col_a`]: value.kilowattHoursSold,
    [`1.part2.${row}_credit_col_c`]: lines["1"],
  };
  for (const [line, field] of Object.entries(PART_II_FIELDS)) cells[field] = lines[line];
  return cells;
}

const GAP_LINES = [
  "1",
  "2",
  "4",
  "5a",
  "5b",
  "5c",
  "5d",
  "6",
  "7g",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
];

/*
 * One facility's Form 8835. A facility that claims the increase by box 8c
 * alone waits for its Form 7220 after its own gaps, answers and the gaps of
 * its lines (Part I only prints while it waits), or lines 9 to 15 are a gap
 * when that Form 7220 cannot cover it (form7220.ts).
 */
export function facilityCopy(
  inputs: ResolverInputs,
  fact: RenewableElectricityFacilityFact,
  pwa: Form7220Inputs = form8835PwaInputs(inputs),
): Form8835Copy {
  const value = fact.value;
  const partI = withPrefix("0.part1.", partILines(value));
  const reason =
    eligibilityGap(value.constructionBegan, value.placedInService, value) ??
    nonOwnerGap(value) ??
    form3468ConflictGap(inputs, value) ??
    smallWindConflictGap(inputs, value) ??
    (renewableFacilityOnForm7211(inputs, value) ? BOTH_PRODUCTION_CREDITS_GAP : undefined);
  if (reason !== undefined) {
    const gap = unsupported(reason);
    const lines = Object.fromEntries(GAP_LINES.map((line) => [line, gap]));
    const cells = { ...partI, ...partIICells(value, lines), [LINE_15_FIELD]: gap };
    return { key: fact.key, cells, waiting: false, credit: facilityCreditOf(value, gap) };
  }
  if (facilityAnswersMissing(value)) return { key: fact.key, cells: partI, waiting: true };
  const figured = productionLines({
    resource: value.resource,
    kilowattHours: value.kilowattHoursSold,
    constructionBegan: value.constructionBegan,
    placedInService: value.placedInService,
    bonds: value.taxExemptBondFinancing,
    increased: increasedCredit(value),
    domesticContent: qualifiesDomesticContent(value),
    energyCommunity: qualifiesEnergyCommunity(value),
  });
  // A gap of the lines comes first; then the Form 7220: it waits, or its gap takes only the increased lines.
  const check = isGap(figured.total) ? {} : form7220CheckOf(fact, pwa);
  if (check.wait !== undefined)
    return { key: fact.key, cells: partI, waiting: true, missing: [check.wait] };
  const pwaGap = check.gap;
  const lines = pwaGap === undefined ? figured.lines : withIncreaseGap(figured.lines, pwaGap);
  const total = pwaGap === undefined ? figured.total : unsupported(pwaGap);
  // Line 15: "Add lines 13 and 14"; a facility's copy has no line 14.
  const cells = { ...partI, ...partIICells(value, lines), [LINE_15_FIELD]: total };
  return { key: fact.key, cells, waiting: false, credit: facilityCreditOf(value, total) };
}

/* The separate form for credits from pass-through entities, or undefined with none. */
export function passThroughCopy(inputs: ResolverInputs): Form8835Copy | undefined {
  const line14: Cell = passThroughCreditOf(inputs);
  if (line14 === undefined || line14 === 0) return undefined;
  const cells: Lines = {
    "0.part1.2a_facility_type": PASS_THROUGH_TYPE,
    [LINE_14_FIELD]: line14,
    [LINE_15_FIELD]: line14,
  };
  return { key: PASS_THROUGH_COPY, cells, waiting: false };
}

/* The facilities that can file: a section 1603 grant allows no credit (coordination-with-department-of-treasury::b01). */
export const facilityFactsOnForm8835 = (inputs: ResolverInputs) =>
  getRenewableElectricityFacilityFacts(inputs.facts).filter(
    (fact) => fact.value.section1603Grant !== true,
  );

/* Every copy: the facilities in the order recorded, the pass-through form last. */
export function form8835Copies(inputs: ResolverInputs): Form8835Copy[] {
  const pwa = form8835PwaInputs(inputs);
  const facilities = facilityFactsOnForm8835(inputs).map((fact) => facilityCopy(inputs, fact, pwa));
  const passThrough = passThroughCopy(inputs);
  return passThrough === undefined ? facilities : [...facilities, passThrough];
}
