/*
 * Schedule C (Form 5713), Tax Effect of the International Boycott Provisions:
 * one fact for the return, the answers the taxpayer states. "Schedule C (Form
 * 5713) is used to compute the loss of tax benefits attributable to
 * participation in or cooperation with an international boycott"
 * (irs-5713-schc-form-2025::sec::purpose-of-form::b01).
 *
 * The method is the taxpayer's choice, one for every operation of the year
 * (irs-5713-schc-form-2025::sec::other-requirements::b01): the international
 * boycott factor of Schedule A (Form 5713), or the taxes and income that
 * Schedule B (Form 5713) identifies as attributable to the boycott operations.
 * Schedules A and B have no rules in this fact's first version, so their
 * results are stated here: the factor (Schedule A line 3) and the line o totals
 * of Schedule B. A join replaces them with the schedules' own results
 * (federal/5713-schedule-c/QUESTIONS.md, "Links to join").
 *
 * No IRS document states any of this: every item is a stated answer.
 */

type FactRow = { key: string; value: unknown; category: string };

export const INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY = "international_boycott.tax_effect";
const TAX_EFFECT_CATEGORY = "foreign";

/* Line 1: "Method used to compute loss of tax benefits (check one)". */
export const BOYCOTT_METHODS = ["boycott_factor", "specifically_attributable"] as const;
export type BoycottMethod = (typeof BOYCOTT_METHODS)[number];

/*
 * Schedule B line o, column (4), split by the Form 1116 category of the taxes:
 * "Enter the appropriate part of this amount on Form 1116"
 * (irs-5713-schc-form-2025::sec::face-page-1::b02). Each part is a reduction
 * on line 12 of that category's Form 1116. Absent: none in that category.
 */
export interface AttributableForeignTaxes {
  passive?: number;
  general?: number;
}

export interface InternationalBoycottTaxEffectValue {
  method?: BoycottMethod;
  /*
   * Schedule A (Form 5713) line 3, a fraction from 0 to 1 (section 999(c)(1)).
   * Needed for the factor method, and for line 6 under either method.
   */
  boycottFactor?: number;
  /* Schedule B line o, column (4): the foreign taxes attributable to the boycott operations. */
  attributableForeignTaxes?: AttributableForeignTaxes;
  /* Line 3a(1): the prorated share of the total income of the controlled foreign corporations. */
  cfcTotalIncomeShare?: number;
  /* Line 3a(2): the prorated share of that income already included under section 951 and 952(b). */
  cfcIncludedIncomeShare?: number;
  /* Schedule B line o, column (5): the prorated share of the CFCs' boycott income. */
  attributableSubpartFIncome?: number;
  /* Schedule B line o, column (6): the taxable income of the IC-DISC attributable to the boycott operations. */
  attributableIcDiscIncome?: number;
}

export interface InternationalBoycottTaxEffectFact {
  key: string;
  value: InternationalBoycottTaxEffectValue;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOptionalAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isOptionalFactor = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && value >= 0 && value <= 1);

const isOptionalMethod = (value: unknown): boolean =>
  value === undefined || (BOYCOTT_METHODS as readonly unknown[]).includes(value);

function isOptionalTaxes(value: unknown): boolean {
  if (value === undefined) return true;
  return isRecord(value) && isOptionalAmount(value.passive) && isOptionalAmount(value.general);
}

function isTaxEffect(value: unknown): value is InternationalBoycottTaxEffectValue {
  return (
    isRecord(value) &&
    isOptionalMethod(value.method) &&
    isOptionalFactor(value.boycottFactor) &&
    isOptionalTaxes(value.attributableForeignTaxes) &&
    isOptionalAmount(value.cfcTotalIncomeShare) &&
    isOptionalAmount(value.cfcIncludedIncomeShare) &&
    isOptionalAmount(value.attributableSubpartFIncome) &&
    isOptionalAmount(value.attributableIcDiscIncome)
  );
}

/* The tax-effect fact: absent, well formed, or malformed (Cade records it again). */
export function readInternationalBoycottTaxEffect(facts: ReadonlyArray<FactRow>): {
  taxEffect?: InternationalBoycottTaxEffectFact;
  malformedKey?: string;
} {
  const row = facts.find(
    (each) =>
      each.category === TAX_EFFECT_CATEGORY && each.key === INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  );
  if (row === undefined) return {};
  return isTaxEffect(row.value)
    ? { taxEffect: { key: row.key, value: row.value } }
    : { malformedKey: row.key };
}

/*
 * The reduction of the foreign tax credit (section 908(a)) once its answers
 * are stated: the factor (Form 1116 line 34), or the attributable taxes of
 * each category (Form 1116 line 12). Undefined while one is missing.
 */
export type BoycottCreditReduction =
  | { method: "boycott_factor"; factor: number }
  | { method: "specifically_attributable"; taxes: { passive: number; general: number } };

export function boycottCreditReduction(
  value: InternationalBoycottTaxEffectValue,
): BoycottCreditReduction | undefined {
  if (value.method === "boycott_factor") {
    return value.boycottFactor === undefined
      ? undefined
      : { method: "boycott_factor", factor: value.boycottFactor };
  }
  if (value.method !== "specifically_attributable") return undefined;
  const taxes = value.attributableForeignTaxes;
  if (taxes === undefined) return undefined;
  return {
    method: "specifically_attributable",
    taxes: { passive: taxes.passive ?? 0, general: taxes.general ?? 0 },
  };
}
