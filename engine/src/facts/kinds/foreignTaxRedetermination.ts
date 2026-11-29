/*
 * Foreign tax redeterminations (Schedule C (Form 1116)): a change in 2025 to a
 * foreign income tax that an earlier U.S. return took into account
 * (irs-1116-schc-inst-2025::sec::who-must-file::b02, b03): an accrued tax paid
 * in a different amount, an accrued tax not paid within 24 months, or a tax
 * refunded. The taxpayer states each one: no official document reports it.
 *
 * Three kinds of fact, all in the "foreign" category:
 * - a redetermination: one payor, one relation back year, one change (Part I
 *   for an increase, Part II for a decrease);
 * - the earlier return: what the original or amended return of a relation back
 *   year showed for the category (Parts III and IV);
 * - a contested tax: one contested foreign tax claimed as a provisional credit
 *   on Form 7204 (Part V), recorded for each year after the election up to the
 *   year the contest is resolved (purpose-of-schedule::b03).
 *
 * Dates are "MM/DD/YYYY", as the form prints them. Amounts are as stated: U.S.
 * dollars unless the name says local currency.
 */

import type { ForeignIncomeCategory } from "./foreignTax.js";

type FactRow = { key: string; value: unknown; category: string };

export interface ForeignTaxRedeterminationValue {
  /* Part I for an increase in the tax accrued; Part II for a refund, a deemed refund or a lower final tax. */
  change: "increase" | "decrease";
  /* The checkbox at the top of the schedule: one schedule for each category. */
  category: ForeignIncomeCategory;
  /*
   * Line h (category section_901j: the sanctioned country) or line i (category
   * treaty_resourced: the treaty country), as an IRS country code.
   */
  categoryCountry?: string;
  /* Column 1: the last day of the U.S. tax year the tax was first taken into account in (specific-instructions::b01). */
  relationBackYearEnd: string;
  /* Columns 2a and 2b: the payor, or the taxpayer when the taxpayer paid the tax (specific-instructions::b02). */
  payorName: string;
  /* The payor's EIN or reference ID. */
  payorId: string;
  /* Column 3: the IRS country code of the country paid (or that refunded). */
  country: string;
  /*
   * Column 4: the day the additional tax was paid (Part I) or refunded (Part II)
   * (part-i::b01, part-ii::b01). Absent under the 2-year rule: the engine
   * enters the day 24 months after the relation back year ends (column 1).
   */
  date?: string;
  /* Column 5: the last day of the foreign tax year the tax relates to. */
  foreignTaxYearEnd: string;
  /* Column 6: the payor's income subject to tax, as on the foreign tax return, in local currency. */
  payorIncomeSubjectToTax: number;
  /*
   * Column 7: the additional tax, or the tax refunded or deemed refunded, in
   * the local currency it is payable in.
   *
   * DECISION (2026-11-28, by the author, facts-1): a refund that the foreign country
   * taxes is stated less that tax. Schedule C's instructions: "Enter the
   * amount of the foreign income tax refunded or deemed refunded in the local
   * currency" (irs-1116-schc-inst-2025::sec::part-ii::b01), with no word on a
   * tax charged on the refund. Pub. 514: "when you refigure the foreign tax
   * credit taken for the original foreign tax, reduce the amount of the
   * refund by the foreign tax paid on the refund", and "you cannot take a
   * separate credit or deduction for this additional foreign tax"
   * (irs-pub-514-2025::sec::notice-to-the-irs-of-redetermination::b08).
   * Reason: column 12, "Revised Tax Paid or Accrued", is column 11 less
   * column 10, and only the net refund makes it the revised tax Pub. 514 gives.
   */
  amountInLocalCurrency: number;
  /*
   * Column 8: the amount in the payor's functional currency. Absent: the payor
   * keeps its books in the local currency ("local", column 7) or in dollars
   * (column 10), as payorFunctionalCurrency says.
   */
  amountInFunctionalCurrency?: number;
  /* Absent: the dollar, the functional currency of every individual without a foreign business unit (Pub. 514). */
  payorFunctionalCurrency?: "us_dollar" | "local";
  /*
   * Column 9: "the exchange rate originally used to convert the local currency
   * ... to U.S. dollars" (specific-instructions::b02), in units of the local
   * currency for one dollar (column 10 divides column 7 by it), as printed on
   * the earlier return: "0.9239". The engine's rate tables start in 2025, so
   * the earlier year's rate is stated.
   */
  originalExchangeRate: string;
  /* Column 11: the payor's tax in dollars on the original or amended return, before this change. */
  taxReportedOnOriginalReturn: number;
  /* Part I column 13: the Form 7204 reference ID of a contested tax (part-i::b01). */
  contestedTaxReferenceId?: string;
  /* Part II column 13: the deemed refund of the section 905(c)(2) 2-year rule (part-ii::b01). */
  twoYearRule?: boolean;
}

/* What the earlier return showed for one category and one relation back year. */
export interface ForeignTaxOriginalReturnValue {
  /* Part III column 3: the category's foreign taxes paid or accrued on the original or amended return. */
  foreignTaxesOnOriginalReturn: number;
  /* Part III column 4: the category's foreign tax credit on that return. */
  creditOnOriginalReturn: number;
  /* Part IV column 3: the total U.S. tax liability on that return. */
  usTaxOnOriginalReturn: number;
}

export interface ContestedForeignTaxValue {
  category: ForeignIncomeCategory;
  categoryCountry?: string;
  /*
   * Column 1: the relation back year (accrual basis) or the year the tax was
   * remitted (cash basis), as on Form 7204 line 1 (part-v::b01).
   */
  relationBackYearEnd: string;
  /* Column 2: the payor, or the taxpayer. */
  payorName: string;
  /* Column 3: the reference ID used on Form 7204. */
  referenceId: string;
  /* Column 4: the IRS country code. */
  country: string;
  /* Column 5: the contested tax claimed as a provisional credit, in dollars. */
  provisionalCredit: number;
  /* Columns 6 and 7. */
  resolved: boolean;
  /* Column 8, for a resolved contest. */
  dateResolved?: string;
  /* Columns 9 and 10, in dollars, for a resolved contest. Absent: none. */
  taxRefunded?: number;
  additionalTaxPaid?: number;
}

export interface ForeignTaxRedeterminationFact {
  key: string;
  value: ForeignTaxRedeterminationValue;
}

export interface ContestedForeignTaxFact {
  key: string;
  value: ContestedForeignTaxValue;
}

const FOREIGN_CATEGORY = "foreign";
const REDETERMINATION_PREFIX = "foreign_tax_redetermination";
const ORIGINAL_RETURN_PREFIX = "foreign_tax_original_return";
const CONTESTED_PREFIX = "contested_foreign_tax";

const twoParts = (key: string, prefix: string): boolean => {
  const parts = key.split(".");
  return parts.length === 2 && parts[0] === prefix && parts[1] !== "";
};

export function makeForeignTaxRedeterminationKey(slug: string): string {
  return `${REDETERMINATION_PREFIX}.${slug}`;
}

export function isForeignTaxRedeterminationKey(key: string): boolean {
  return twoParts(key, REDETERMINATION_PREFIX);
}

export function makeContestedForeignTaxKey(slug: string): string {
  return `${CONTESTED_PREFIX}.${slug}`;
}

export function isContestedForeignTaxKey(key: string): boolean {
  return twoParts(key, CONTESTED_PREFIX);
}

/* Box e names its sanctioned country on line h, and box f its treaty country on line i. */
export function categoryNamesCountry(category: ForeignIncomeCategory): boolean {
  return category === "section_901j" || category === "treaty_resourced";
}

/*
 * One Schedule C for each category, and for each sanctioned or treaty country
 * of box e or f: "passive", "section_901j_ir".
 */
export function scheduleCCopyId(category: ForeignIncomeCategory, country?: string): string {
  return country && categoryNamesCountry(category)
    ? `${category}_${country.toLowerCase()}`
    : category;
}

/* "foreign_tax_original_return.general.2024": the earlier return of one copy's relation back year. */
export function makeForeignTaxOriginalReturnKey(copyId: string, year: string): string {
  return `${ORIGINAL_RETURN_PREFIX}.${copyId}.${year}`;
}

const inForeign = (facts: ReadonlyArray<FactRow>, test: (key: string) => boolean) =>
  facts.filter((row) => row.category === FOREIGN_CATEGORY && test(row.key));

/* Every redetermination fact, in the order recorded. */
export function getForeignTaxRedeterminationFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignTaxRedeterminationFact[] {
  return inForeign(facts, isForeignTaxRedeterminationKey).map((row) => ({
    key: row.key,
    value: row.value as ForeignTaxRedeterminationValue,
  }));
}

/* Every contested tax fact, in the order recorded. */
export function getContestedForeignTaxFacts(
  facts: ReadonlyArray<FactRow>,
): ContestedForeignTaxFact[] {
  return inForeign(facts, isContestedForeignTaxKey).map((row) => ({
    key: row.key,
    value: row.value as ContestedForeignTaxValue,
  }));
}
