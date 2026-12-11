/*
 * Schedule C (Form 5713), Tax Effect of the International Boycott Provisions:
 * one fact for the return, the answers the taxpayer states that neither
 * Schedule A nor Schedule B (Form 5713) gives. "Schedule C (Form 5713) is used
 * to compute the loss of tax benefits attributable to participation in or
 * cooperation with an international boycott"
 * (irs-5713-schc-form-2025::sec::purpose-of-form::b01).
 *
 * The other answers have their own facts: the method is
 * international_boycott.loss_method (internationalBoycottMethod.ts), the
 * factor is Schedule A line 3 (internationalBoycottFactor.ts), and the line o
 * totals are Schedule B's (internationalBoycottAttribution.ts). This fact holds
 * only the line 3a shares, which come from the Form 5471 work, the split of
 * Schedule B's foreign taxes by Form 1116 category, which Schedule B does not
 * record, and whether the IC-DISC reports the line 4 amount.
 *
 * No IRS document states any of this: every item is a stated answer.
 */

type FactRow = { key: string; value: unknown; category: string };

export const INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY = "international_boycott.tax_effect";
const TAX_EFFECT_CATEGORY = "foreign";

/*
 * Schedule B line o, column (4), split by the Form 1116 category of the taxes:
 * "Enter the appropriate part of this amount on Form 1116"
 * (irs-5713-schc-form-2025::sec::face-page-1::b02). Each part is a reduction
 * on line 12 of that category's Form 1116. Needed only when the return claims
 * taxes in both categories; absent: none in that category.
 */
export interface AttributableForeignTaxes {
  passive?: number;
  general?: number;
}

export interface InternationalBoycottTaxEffectValue {
  /* Line 3a(1): the prorated share of the total income of the controlled foreign corporations. */
  cfcTotalIncomeShare?: number;
  /* Line 3a(2): the prorated share of that income already included under section 951 and 952(b). */
  cfcIncludedIncomeShare?: number;
  /* The parts of Schedule B line o, column (4), by Form 1116 category. */
  attributableForeignTaxes?: AttributableForeignTaxes;
  /*
   * Line 4a(3) or 4b: the IC-DISC includes the amount in the deemed
   * distribution it reports to the shareholder ("the IC-DISC will include it
   * on line 10, Part I, Schedule J, Form 1120-IC-DISC",
   * irs-5713-schc-form-2025::sec::face-page-1::b03). False when it does not,
   * as an IC-DISC whose tax year differs from its controlled group's need not
   * (::other-requirements::b01): the shareholder then reports it as a dividend.
   */
  icDiscReportsBoycottIncome?: boolean;
}

export interface InternationalBoycottTaxEffectFact {
  key: string;
  value: InternationalBoycottTaxEffectValue;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOptionalAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

function isOptionalTaxes(value: unknown): boolean {
  if (value === undefined) return true;
  return isRecord(value) && isOptionalAmount(value.passive) && isOptionalAmount(value.general);
}

function isTaxEffect(value: unknown): value is InternationalBoycottTaxEffectValue {
  return (
    isRecord(value) &&
    isOptionalAmount(value.cfcTotalIncomeShare) &&
    isOptionalAmount(value.cfcIncludedIncomeShare) &&
    isOptionalTaxes(value.attributableForeignTaxes) &&
    (value.icDiscReportsBoycottIncome === undefined ||
      typeof value.icDiscReportsBoycottIncome === "boolean")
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
