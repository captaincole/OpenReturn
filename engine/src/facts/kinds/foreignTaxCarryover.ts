/*
 * The foreign tax carryover by year, for Schedule B (Form 1116), the Foreign
 * Tax Carryover Reconciliation Schedule. No 2025 document prints these
 * amounts: the taxpayer states them from last year's Schedule B and from what
 * happened since that return was filed. One answer for each separate category
 * (passive, general), the two categories the engine figures a Form 1116 for.
 *
 * Each answer is optional by design. With none, Schedule B does not file and
 * Form 1116 line 10 takes the one stated carryover (PRIOR_YEAR_KEYS
 * foreignTaxCarryoverPassive / General). With one, Schedule B files for the
 * category and its line 3 column (xiv) is Form 1116 line 10
 * (irs-1116-schb-inst-2025::sec::line-3::b01).
 */

type FactRow = { key: string; value: unknown; category: string };

export type ForeignTaxCarryoverCategory = "passive" | "general";

export const FOREIGN_TAX_CARRYOVER_CATEGORY = "foreign";

export const FOREIGN_TAX_CARRYOVER_KEYS = {
  byYear: {
    passive: "prior_year.foreign_tax_carryover_by_year_passive",
    general: "prior_year.foreign_tax_carryover_by_year_general",
  },
  /*
   * Schedule B line 7: the part of 2025's unused foreign tax carried back to
   * 2024, the actual amount or an estimate (irs-1116-schb-inst-2025::sec::line-7::b01).
   * A number, 0 when none. It changes the 2024 return, so it is stated, never
   * figured. Asked whenever Schedule B files for the category.
   */
  carryback: {
    passive: "foreign_tax_credit.carryback_to_2024_passive",
    general: "foreign_tax_credit.carryback_to_2024_general",
  },
} as const;

/*
 * The ten tax years a 2025 Schedule B carries, oldest first: column (i), the
 * 10th preceding tax year, is 2015; column (xii), the 1st preceding, is 2024.
 */
export const CARRYOVER_YEARS = [
  2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024,
] as const;
export type CarryoverYear = (typeof CARRYOVER_YEARS)[number];

/* Amounts by the tax year the unused foreign tax arose: { "2016": 350 }. A year left out is none. */
export type AmountsByYear = Partial<Record<string, number>>;

/* One of lines 2c to 2g: a domestic audit adjustment or another adjustment (line-2b::b01). */
export interface OtherCarryoverAdjustment {
  /* The brief description the line prints after its letter. */
  description: string;
  /* Signed: a decrease is negative. */
  amounts: AmountsByYear;
}

export interface ForeignTaxCarryoverByYearValue {
  /*
   * Line 1: last year's Schedule B line 8, by the year the tax arose; the 2024
   * column is last year's column (xiii) (irs-1116-schb-inst-2025::sec::line-1::b01).
   * Each amount at least 0.
   */
  carryover: AmountsByYear;
  /*
   * Line 2a: last year's line 7 (the estimated carryback from 2024 to 2023)
   * and the actual carryback found since. Line 2a is the estimate less the
   * actual (line-2a::b01, b02). Absent: no estimate was used.
   */
  carrybackFrom2024?: { estimated: number; actual: number };
  /* Line 2b: adjustments for section 905(c) redeterminations, signed (line-2b::b01). Absent: none. */
  redeterminations?: AmountsByYear;
  /* Lines 2c to 2g. Absent: none. */
  otherAdjustments?: OtherCarryoverAdjustment[];
}

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isYear = (key: string) => CARRYOVER_YEARS.some((year) => String(year) === key);

function isAmounts(value: unknown, signed: boolean): value is AmountsByYear {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.entries(value).every(
    ([key, amount]) => isYear(key) && isNumber(amount) && (signed || amount >= 0),
  );
}

function isOtherAdjustment(value: unknown): value is OtherCarryoverAdjustment {
  const row = value as Partial<OtherCarryoverAdjustment> | null;
  return (
    typeof row === "object" &&
    row !== null &&
    typeof row.description === "string" &&
    row.description !== "" &&
    isAmounts(row.amounts, true)
  );
}

function isCarryback(value: unknown): boolean {
  const pair = value as { estimated?: unknown; actual?: unknown } | null;
  return (
    typeof pair === "object" &&
    pair !== null &&
    isNumber(pair.estimated) &&
    isNumber(pair.actual) &&
    pair.estimated >= 0 &&
    pair.actual >= 0
  );
}

function isByYearValue(value: unknown): value is ForeignTaxCarryoverByYearValue {
  const answer = value as Partial<ForeignTaxCarryoverByYearValue> | null;
  if (typeof answer !== "object" || answer === null) return false;
  if (!isAmounts(answer.carryover, false)) return false;
  if (answer.carrybackFrom2024 !== undefined && !isCarryback(answer.carrybackFrom2024)) {
    return false;
  }
  if (answer.redeterminations !== undefined && !isAmounts(answer.redeterminations, true)) {
    return false;
  }
  const others = answer.otherAdjustments;
  return others === undefined || (Array.isArray(others) && others.every(isOtherAdjustment));
}

/*
 * The category's answer; undefined when not recorded. An answer that is not
 * well formed is null, so no carryover is dropped without a word.
 */
export function getForeignTaxCarryoverByYear(
  facts: ReadonlyArray<FactRow>,
  category: ForeignTaxCarryoverCategory,
): ForeignTaxCarryoverByYearValue | null | undefined {
  const row = facts.find((fact) => fact.key === FOREIGN_TAX_CARRYOVER_KEYS.byYear[category]);
  if (row === undefined) return undefined;
  return isByYearValue(row.value) ? row.value : null;
}

/* The stated carryback to 2024; undefined when not recorded or not a number at least 0. */
export function getForeignTaxCarryback(
  facts: ReadonlyArray<FactRow>,
  category: ForeignTaxCarryoverCategory,
): number | undefined {
  const value = facts.find(
    (fact) => fact.key === FOREIGN_TAX_CARRYOVER_KEYS.carryback[category],
  )?.value;
  return isNumber(value) && value >= 0 ? value : undefined;
}
