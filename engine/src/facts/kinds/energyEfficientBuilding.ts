/*
 * Form 7205, the energy efficient commercial buildings deduction (section
 * 179D). "Use Form 7205 to: Calculate and claim the deduction under section
 * 179D for qualifying energy efficient commercial building property placed in
 * service during the tax year" (irs-7205-inst-2025::sec::general-instructions::b01).
 * One fact is one row of Part I: the energy efficient property (EEP) of one
 * building, either energy efficient commercial building property (EECBP) or
 * energy efficient building retrofit property (EEBRP); "If both EECBP and EEBRP
 * were installed on or in the same building, enter the EECBP information on a
 * separate line" (part-i-building-and-eep-information::b02).
 *
 * The taxpayer states each answer from the building's records: the qualified
 * individual's certification, the energy model, the cost records, the
 * ownership agreement and, for a designer, the owner's written allocation. No
 * official form holds them, and no information return reports them.
 *
 * A partnership or S corporation takes the deduction on its own return, so a
 * K-1 holder states no fact of this kind: the K-1's ordinary income already
 * holds it.
 */

import { isIsoDate } from "./depreciation.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * The header boxes: "Building owner" or "Designer of energy efficient property
 * (EEP)" (irs-7205-inst-2025::sec::who-is-claiming-the-deduction::b01). A
 * designer is the person primarily responsible for designing EEP installed on
 * or in a building that a specified tax-exempt entity owns, and holds the
 * owner's written allocation.
 */
export type BuildingClaimant = "owner" | "designer";

/*
 * Where the deduction goes on the return, and the cost it lowers. "If a
 * deduction is allowed under section 179D with respect to any EECBP, the
 * basis of such property shall be reduced by the amount of the deduction so
 * allowed" (who-is-claiming-the-deduction::b01).
 * - business: a Schedule C business: line 27a (irs-1040sc-inst-2025::sec::line-27a::b01).
 * - rental: a Schedule E property: line 19 (irs-1040se-inst-2025::sec::line-19::b01).
 * `asset` names the activity's 2025 asset (its depreciation fact) that holds
 * the cost of the EECBP; an owner of EECBP states it. A designer owns no
 * property, and EEBRP was placed in service in an earlier year, so neither
 * names one.
 */
export type BuildingDeductionOn =
  | { kind: "business"; businessKey: string; asset?: string }
  | { kind: "rental"; rentalKey: string; asset?: string };

/* Part III: the qualified individual (or, for EEBRP, the qualified professional) who certified the property. */
export interface BuildingCertifier {
  name: string;
  /* YYYY-MM-DD. For EEBRP, the date of the qualifying final certification. */
  date: string;
  employer: string;
  address: string;
}

/* Part IV, a designer only: the owner's written allocation. */
export interface DesignerAllocation {
  /* Column (a): the specified tax-exempt entity that owns the building. */
  identifiedOwner: string;
  /* Column (b), YYYY-MM-DD. */
  date: string;
  /* Column (c): the owner's authorized representative who completed the allocation. */
  representativeName: string;
  /* Column (d). */
  representativeAddress: string;
  /* Line 2 column (j): the deduction the owner allocated to the designer, in dollars. */
  amount: number;
}

export interface EnergyEfficientBuildingFactValue {
  claimant: BuildingClaimant;
  /* Line 1 column (a): "the name, street address, city or town, state, and ZIP code of building(s)". */
  building: { name?: string; street: string; city: string; state: string; zip: string };
  /* Column (b): the date the EEP was placed in service, YYYY-MM-DD. */
  placedInService: string;
  /* Column (e): true for EEBRP installed under a qualified retrofit plan; false for EECBP. */
  retrofitPlan: boolean;
  /*
   * Column (c): the EECBP energy savings percentage, or the EEBRP energy use
   * intensity reduction, as a percent ("41.37" for 41.37%).
   */
  savingsPercent: number;
  /* Column (d): the increased deduction amount criteria are met (prevailing wage and apprenticeship, or installation begun before January 29, 2023). */
  increasedAmountCriteriaMet: boolean;
  /*
   * YYYY-MM-DD: the day installation of the EEP (or of the property under the
   * qualified retrofit plan) began. Asked only with column (d) checked: an
   * installation begun before January 29, 2023 meets column (d) with no
   * Form 7220 (irs-7205-inst-2025::sec::part-i-building-and-eep-information::b02;
   * irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01).
   * Absent with column (d) checked: a property placed in service before that
   * day needs no date; one placed in service from that day waits on this fact
   * for the date (federal/7205/form7220.ts).
   */
  installationBegan?: string;
  /* Column (g): the building square footage. */
  squareFootage: number;
  /*
   * Line 2 column (a) worksheet line 1: "the total deduction for the building
   * claimed in the prior 3 tax years* by you and/or any other parties" (4
   * years for a designer), in dollars; 0 when none
   * (irs-7205-inst-2025::sec::part-ii-computation-of-energy::b01).
   */
  priorDeductions: number;
  /* Column (g) of line 2: the cost of the EEP placed in service, the taxpayer's allocated portion. */
  cost: number;
  /* Column (h): the taxpayer's ownership percentage of the building; 100 when absent. */
  ownershipPercent?: number;
  certifier: BuildingCertifier;
  /* Part IV and column (j); a designer states it, an owner does not. */
  allocation?: DesignerAllocation;
  deductionOn: BuildingDeductionOn;
}

export interface EnergyEfficientBuildingFact {
  key: string;
  value: EnergyEfficientBuildingFactValue;
}

const BUILDING_CATEGORY = "other";
const BUILDING_PREFIX = "energy_efficient_building.";

export const makeEnergyEfficientBuildingFactKey = (slug: string) => `${BUILDING_PREFIX}${slug}`;

export const isEnergyEfficientBuildingFactKey = (key: string) =>
  key.startsWith(BUILDING_PREFIX) &&
  key.length > BUILDING_PREFIX.length &&
  !key.slice(BUILDING_PREFIX.length).includes(".");

const HUNDRED_PERCENT = 100;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const isText = (value: unknown) => typeof value === "string" && value !== "";
const isAmount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const hasTexts = (value: unknown, names: ReadonlyArray<string>) =>
  isRecord(value) && names.every((name) => isText(value[name]));

const isOptionalText = (value: unknown) => value === undefined || isText(value);

function isDeductionOn(value: unknown): value is BuildingDeductionOn {
  if (!isRecord(value) || !isOptionalText(value.asset)) return false;
  if (value.kind === "business") return isText(value.businessKey);
  return value.kind === "rental" && isText(value.rentalKey);
}

const isCertifier = (value: unknown) =>
  hasTexts(value, ["name", "employer", "address"]) && isRecord(value) && isIsoDate(value.date);

const isAllocation = (value: unknown) =>
  hasTexts(value, ["identifiedOwner", "representativeName", "representativeAddress"]) &&
  isRecord(value) &&
  isIsoDate(value.date) &&
  isAmount(value.amount);

const isOwnership = (value: unknown) =>
  value === undefined || (isAmount(value) && (value as number) <= HUNDRED_PERCENT);

/* A designer states the allocation and claims on a business with no asset; an owner states no allocation. */
function claimantFits(fact: Record<string, unknown>): boolean {
  if (fact.claimant === "designer") {
    return (
      isAllocation(fact.allocation) &&
      isRecord(fact.deductionOn) &&
      fact.deductionOn.kind === "business" &&
      fact.deductionOn.asset === undefined
    );
  }
  return fact.claimant === "owner" && fact.allocation === undefined;
}

const hasAmounts = (fact: Record<string, unknown>) =>
  isAmount(fact.savingsPercent) &&
  isAmount(fact.squareFootage) &&
  (fact.squareFootage as number) > 0 &&
  isAmount(fact.priorDeductions) &&
  isAmount(fact.cost) &&
  isOwnership(fact.ownershipPercent);

function isEnergyEfficientBuilding(value: unknown): value is EnergyEfficientBuildingFactValue {
  if (!isRecord(value)) return false;
  return (
    hasTexts(value.building, ["street", "city", "state", "zip"]) &&
    isRecord(value.building) &&
    isOptionalText(value.building.name) &&
    isIsoDate(value.placedInService) &&
    typeof value.retrofitPlan === "boolean" &&
    typeof value.increasedAmountCriteriaMet === "boolean" &&
    (value.installationBegan === undefined || isIsoDate(value.installationBegan)) &&
    hasAmounts(value) &&
    isCertifier(value.certifier) &&
    isDeductionOn(value.deductionOn) &&
    claimantFits(value)
  );
}

/* Every building fact, in the order recorded (Part I lists them in this order); a malformed one is left out and listed. */
export function readEnergyEfficientBuildingFacts(facts: ReadonlyArray<FactRow>): {
  buildings: EnergyEfficientBuildingFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === BUILDING_CATEGORY && isEnergyEfficientBuildingFactKey(row.key),
  );
  return {
    buildings: rows
      .filter((row) => isEnergyEfficientBuilding(row.value))
      .map((row) => ({ key: row.key, value: row.value as EnergyEfficientBuildingFactValue })),
    malformedKeys: rows
      .filter((row) => !isEnergyEfficientBuilding(row.value))
      .map((row) => row.key),
  };
}
