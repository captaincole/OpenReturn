/*
 * FTB 3521, the California low-income housing credit. The California Tax
 * Credit Allocation Committee (CTCAC) authorizes the credit of each project
 * (ca-3521-inst-2025::sec::b-ca-and-federal-differences::b01); its
 * certificate, form CTCAC 3521A, and the housing sponsor's taxpayer
 * certification are not FTB forms, so their amounts are stated answers. The
 * California Schedules K-1 are not in the engine either: a pass-through
 * credit is stated as the K-1 prints it.
 *
 * Three inputs:
 * - one fact per building the taxpayer owns directly (line 2 and Part III);
 * - one fact per entity that passed a credit through on a Schedule K-1 (100S,
 *   541, 565 or 568) (line 3);
 * - last year's carryover (line 8), the 2024 FTB 3521 line 13.
 *
 * A credit that FTB 3801-CR did not allow last year (its column (b)) stays a
 * California passive credit fact of code 172 (caPassiveCredit.ts): it is an
 * FTB 3801-CR line, not an FTB 3521 line.
 */

import type { LowIncomeFractions } from "./lowIncomeHousingBuilding.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * How the building's allocation sets its applicable percentage (General
 * Information B, item 2, ca-3521-inst-2025::sec::b-ca-and-federal-differences::b04
 * to ::b06):
 * - new_not_federally_subsidized: a new building, not federally subsidized,
 *   with an allocation after 1989;
 * - federally_subsidized_2020: a new federally subsidized building with an
 *   allocation from the additional $500,000,000 of 2020 or after;
 * - federally_subsidized_or_at_risk: a new federally subsidized building, or
 *   an existing building "at risk of conversion", with an allocation after 1989;
 * - substantial_rehabilitation_2001: a building at least 15 years old with an
 *   allocation from the $70,000,000 of 2001 or after, for substantial
 *   rehabilitation;
 * - farmworker_federally_subsidized: federally subsidized farmworker housing.
 */
export type CaHousingAllocation =
  | "new_not_federally_subsidized"
  | "federally_subsidized_2020"
  | "federally_subsidized_or_at_risk"
  | "substantial_rehabilitation_2001"
  | "farmworker_federally_subsidized";

export const CA_HOUSING_ALLOCATIONS: ReadonlyArray<CaHousingAllocation> = [
  "new_not_federally_subsidized",
  "federally_subsidized_2020",
  "federally_subsidized_or_at_risk",
  "substantial_rehabilitation_2001",
  "farmworker_federally_subsidized",
];

/* Part III line 19's inputs: the allocation, the credit year, and the Treasury percentage it uses. */
export interface CaHousingApplicablePercentage {
  allocation: CaHousingAllocation;
  /* 2025's year of the 4-year California credit period: 1 to 4 (::b06, item 3). */
  creditYear: number;
  /*
   * The first and third allocations only: "the percentage prescribed by the
   * Secretary of the Treasury" for the building, as a decimal (9% is 0.09):
   * the federal applicable percentage of the month it was placed in service.
   */
  treasuryPercentage?: number;
}

/* Line 2 and Part III: one building the taxpayer owns directly. */
export interface CaLowIncomeHousingBuildingFactValue {
  /* The building identification number (BIN). */
  buildingIdentificationNumber: string;
  /* The month the building was placed in service, YYYY-MM (Part III line 14). */
  placedInService: string;
  /* The 2025 credit the certificate, form CTCAC 3521A, designates. Absent: no certificate yet. */
  certificateCredit?: number;
  /*
   * The credit stated in the housing sponsor's taxpayer certification, for a
   * building with no certificate yet (taxable years from 2023,
   * ca-3521-inst-2025::sec::b-ca-and-federal-differences::b02).
   */
  taxpayerCertificationCredit?: number;
  /*
   * Required when claiming via taxpayerCertificationCredit without form CTCAC
   * 3521A: the taxpayer's pro rata share of the applicable percentage for the
   * credit year multiplied by the building's qualified basis set forth in the
   * CTCAC preliminary reservation (ca-rtc-2025::sec::s17058::b-2-C-i;
   * ca-3521-inst-2025::sec::b-ca-and-federal-differences::b02).
   */
  preliminaryReservationCreditCap?: number;
  /* Line 1: the eligible basis decreased since the certificate was received. */
  eligibleBasisDecreased: boolean;
  /* Part III, only with a decrease: line 16, the eligible basis of the building now. */
  eligibleBasis?: number;
  /* Part III line 17: the units and floor space at the close of the year. */
  yearEnd?: LowIncomeFractions;
  /* Part III line 19. */
  applicablePercentage?: CaHousingApplicablePercentage;
  /*
   * The building is held through a disregarded single member LLC
   * (ca-3521-inst-2025::sec::d-limitations::b02; ca-rtc-2025::sec::s17039::g-2).
   */
  throughDisregardedSmllc?: boolean;
}

/* Line 3's rows: which Schedule K-1 passed the credit through (the form). */
export type CaHousingEntityType = "s_corporation" | "estate_or_trust" | "partnership";

export const CA_HOUSING_ENTITY_TYPES: ReadonlyArray<CaHousingEntityType> = [
  "s_corporation",
  "estate_or_trust",
  "partnership",
];

/* Line 3: one entity's pass-through credit (ca-3521-inst-2025::sec::part-i-available-credit::b01). */
export interface CaLowIncomeHousingPassThroughFactValue {
  /* Schedule K-1 (100S) line 13a, (541) line 13d, or (565 or 568) line 15b (the form). */
  entityType: CaHousingEntityType;
  entityName: string;
  /* The entity's identification number: California corporation number, FEIN, etc. */
  entityId: string;
  /* The BIN of the building behind the credit, as the K-1 statement gives it. */
  buildingIdentificationNumber: string;
  /* The credit as the K-1 reports it. */
  credit: number;
  /* The credit is from a passive activity (line 5). */
  passive: boolean;
  /*
   * A passive credit only: the interest in the entity was acquired, or its
   * building placed in service, before 1990 (FTB 3801-CR Worksheet 2, not 3).
   */
  interestAcquiredBefore1990?: boolean;
  /* A passive credit only: the entity is a publicly traded partnership. */
  publiclyTradedPartnership?: boolean;
  /* The credit came through a disregarded single member LLC (ca-3521-inst-2025::sec::d-limitations::b02). */
  throughDisregardedSmllc?: boolean;
}

export interface CaLowIncomeHousingBuildingFact {
  key: string;
  value: CaLowIncomeHousingBuildingFactValue;
}

export interface CaLowIncomeHousingPassThroughFact {
  key: string;
  value: CaLowIncomeHousingPassThroughFactValue;
}

export const CA_LOW_INCOME_HOUSING_KEYS = {
  /*
   * Line 8: "Low-income housing credit carryover from prior year" (the form),
   * the 2024 FTB 3521 line 13. A number; 0 when none. The credit carries over
   * "until exhausted" (ca-3521-inst-2025::sec::f-carryover::b01).
   */
  carryover: "prior_year.ca_low_income_housing_credit_carryover",
  /*
   * A boolean: a prior-year carryover on line 8 came from a disregarded
   * business entity. R&TC section 17039(g)(2) applies the regular-tax
   * difference limit to "any credit carryover from prior years" generated by
   * the disregarded business entity (ca-rtc-2025::sec::s17039::g-2;
   * ca-3521-inst-2025::sec::d-limitations::b02). Absent: the carryover did not
   * come from a disregarded entity.
   */
  carryoverThroughDisregardedSmllc: "ca_low_income_housing.carryover_through_disregarded_smllc",
} as const;

const BUILDING_CATEGORY = "rental";
const BUILDING_PREFIX = "ca_low_income_housing_building.";
const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_low_income_housing_pass_through.";

export function makeCaLowIncomeHousingBuildingFactKey(slug: string): string {
  return `${BUILDING_PREFIX}${slug}`;
}

export function makeCaLowIncomeHousingPassThroughFactKey(entitySlug: string): string {
  return `${PASS_THROUGH_PREFIX}${entitySlug}`;
}

const hasPrefix = (key: string, prefix: string) => {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === prefix && parts[1] !== "";
};

export const isCaLowIncomeHousingBuildingFactKey = (key: string) => hasPrefix(key, BUILDING_PREFIX);
export const isCaLowIncomeHousingPassThroughFactKey = (key: string) =>
  hasPrefix(key, PASS_THROUGH_PREFIX);

/* Every building fact, in the order recorded: the order of Part III's columns. */
export function getCaLowIncomeHousingBuildingFacts(
  facts: ReadonlyArray<FactRow>,
): CaLowIncomeHousingBuildingFact[] {
  return facts
    .filter(
      (row) => row.category === BUILDING_CATEGORY && isCaLowIncomeHousingBuildingFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaLowIncomeHousingBuildingFactValue }));
}

/* Every pass-through credit fact, in the order recorded. */
export function getCaLowIncomeHousingPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaLowIncomeHousingPassThroughFact[] {
  return facts
    .filter(
      (row) =>
        row.category === PASS_THROUGH_CATEGORY && isCaLowIncomeHousingPassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaLowIncomeHousingPassThroughFactValue }));
}
