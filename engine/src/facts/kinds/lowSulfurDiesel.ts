/*
 * Form 8896: the low sulfur diesel fuel production credit of a small business
 * refiner (section 45H; irs-8896-form-2025::sec::purpose-of-form::b01). One
 * fact per refinery facility of a Schedule C business, from the refiner's own
 * records: the 2025 gallons, the facility's qualified costs of 2003 to 2009,
 * its 2002 refinery runs, the credits of earlier years and the IRS
 * certification. No information return reports them, so they are stated
 * answers.
 *
 * A credit from a partnership or S corporation is not a fact of this kind: it
 * is the K-1's box 15 or box 13 code AI (federal/passThrough), which Form 3800
 * line 1m and Form 8896 line 7 read. A cooperative's notice of credit
 * allocation is a stated Form 3800 line 1m credit with the cooperative's EIN.
 */

import type { BusinessExpenses } from "./business.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * The business deduction the credit lowers: "Unless you elect not to take this
 * credit, your deductions will be reduced by the amount of your credit. For
 * details, see section 280C(d)" (irs-8896-form-2025::sec::qualified-costs::b02).
 * A Schedule C expense line, or "otherExpenses" for a Part V entry. Depreciation
 * and depletion are figured on their own forms, so they are not on the list.
 */
export type LowSulfurDieselDeductionLine =
  Exclude<keyof BusinessExpenses, "depreciation" | "depletion"> | "otherExpenses";

export interface LowSulfurDieselFactValue {
  /* The Schedule C business (`business.<id>`) that owns the refinery and deducts its costs. */
  businessKey: string;
  /*
   * Line 1: "the number of gallons of diesel fuel produced with a sulfur
   * content of 15 parts per million or less" at the facility in 2025
   * (irs-8896-form-2025::sec::line-1::b01).
   */
  gallonsProduced: number;
  /*
   * Line 3: the facility's qualified costs, paid or incurred from January 1,
   * 2003 to the end of the applicable period (December 31, 2009 at the latest)
   * to meet the EPA highway diesel fuel sulfur rules (irs-8896-form-2025::sec::qualified-costs::b01).
   */
  qualifiedCosts: number;
  /*
   * Line 3: the refiner's average daily domestic refinery runs, in barrels,
   * for the 1-year period ending on December 31, 2002, counting only the
   * refineries it or a related person held on April 1, 2003
   * (irs-8896-form-2025::sec::small-business-refiner::b01, form-8896-rev-12-2019-page-2::b01).
   */
  averageDailyRefineryRuns2002: number;
  /*
   * Line 4: the facility's credits allowed for all prior tax years (as
   * determined for line 6, irs-8896-form-2025::sec::line-4::b01). 0 when 2025
   * is the first year.
   */
  priorYearCredits: number;
  /*
   * The IRS certified that the facility's qualified costs will result in
   * compliance with the EPA rules (irs-8896-form-2025::sec::qualified-costs::b01;
   * section 45H(e)(1): "No credit shall be allowed unless" it is obtained).
   */
  certifiedByIrs: boolean;
  /*
   * More than 1,500 individuals were engaged in the refinery operations of the
   * business on any day of 2025: then it "is not a small business refiner for
   * a tax year" (irs-8896-form-2025::sec::small-business-refiner::b01).
   */
  moreThan1500RefineryEmployees: boolean;
  /* The Schedule C line whose deduction the credit lowers (section 280C(d)). */
  deductionReducedOn: LowSulfurDieselDeductionLine;
  /*
   * With deductionReducedOn "otherExpenses" only, and then required: the
   * description of the business fact's Part V entry, as stated there. The
   * first entry with that description takes the reduction.
   */
  otherExpense?: string;
  /*
   * Section 45H(g): the refiner elects not to take the credit for 2025
   * (irs-8896-form-2025::sec::qualified-costs::b02, "Unless you elect not to
   * take this credit"). The election applies to the entire taxable year
   * (usc-26-2025::sec::s45h::g), so every non-spouse facility on the return must
   * make the same election and cooperative patron credits (section 45H(f)(2)(B))
   * cannot be claimed either. When all facilities elect out, Form 8896 does not
   * file and the deduction stays whole.
   */
  electNotToClaim?: boolean;
}

export interface LowSulfurDieselFact {
  key: string;
  value: LowSulfurDieselFactValue;
}

const LOW_SULFUR_DIESEL_CATEGORY = "self_employment";
const LOW_SULFUR_DIESEL_PREFIX = "low_sulfur_diesel.";

export function makeLowSulfurDieselFactKey(facilityId: string): string {
  return `${LOW_SULFUR_DIESEL_PREFIX}${facilityId}`;
}

export function isLowSulfurDieselFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === LOW_SULFUR_DIESEL_PREFIX && parts[1] !== "";
}

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const DEDUCTION_LINES: ReadonlyArray<LowSulfurDieselDeductionLine> = [
  "advertising",
  "carAndTruck",
  "commissionsAndFees",
  "contractLabor",
  "employeeBenefitPrograms",
  "insurance",
  "mortgageInterest",
  "otherInterest",
  "legalAndProfessional",
  "office",
  "pensionAndProfitSharing",
  "rentVehiclesMachinery",
  "rentOtherProperty",
  "repairs",
  "supplies",
  "taxesAndLicenses",
  "travel",
  "deductibleMeals",
  "utilities",
  "wages",
  "energyEfficientBuildings",
  "otherExpenses",
];

/* A Part V entry is named exactly when the line is Part V. */
const namesItsOtherExpense = (fact: Record<string, unknown>) =>
  fact.deductionReducedOn === "otherExpenses"
    ? typeof fact.otherExpense === "string" && fact.otherExpense !== ""
    : fact.otherExpense === undefined;

function isLowSulfurDiesel(value: unknown): value is LowSulfurDieselFactValue {
  if (typeof value !== "object" || value === null) return false;
  const fact = value as Record<string, unknown>;
  return (
    typeof fact.businessKey === "string" &&
    isAmount(fact.gallonsProduced) &&
    isAmount(fact.qualifiedCosts) &&
    isAmount(fact.averageDailyRefineryRuns2002) &&
    isAmount(fact.priorYearCredits) &&
    typeof fact.certifiedByIrs === "boolean" &&
    typeof fact.moreThan1500RefineryEmployees === "boolean" &&
    DEDUCTION_LINES.includes(fact.deductionReducedOn as LowSulfurDieselDeductionLine) &&
    namesItsOtherExpense(fact) &&
    (fact.electNotToClaim === undefined || typeof fact.electNotToClaim === "boolean")
  );
}

/* Every low sulfur diesel fact, in the order recorded; a malformed one is left out and listed. */
export function readLowSulfurDieselFacts(facts: ReadonlyArray<FactRow>): {
  facilities: LowSulfurDieselFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === LOW_SULFUR_DIESEL_CATEGORY && isLowSulfurDieselFactKey(row.key),
  );
  return {
    facilities: rows
      .filter((row) => isLowSulfurDiesel(row.value))
      .map((row) => ({ key: row.key, value: row.value as LowSulfurDieselFactValue })),
    malformedKeys: rows.filter((row) => !isLowSulfurDiesel(row.value)).map((row) => row.key),
  };
}
