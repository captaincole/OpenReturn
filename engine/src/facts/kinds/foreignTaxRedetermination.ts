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
 * - a contested tax: one contested foreign tax claimed as a provisional credit.
 *   Two forms read the same fact. Form 7204 makes the election on the return of
 *   the year in its column 1 (line 1); Schedule C Part V reports the contest on
 *   each later return up to the year the contest is resolved
 *   (purpose-of-schedule::b03; irs-7204-inst-2025::sec::how-to-file::b01).
 *
 * Dates are "MM/DD/YYYY", as the form prints them. Amounts are as stated: U.S.
 * dollars unless the field notes local currency.
 */

import { isoDayOf } from "../../currency/rates.js";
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
  /* Column 6: the payor's income subject to tax, as on the foreign tax return, in local currency (translated to U.S. dollars by originalExchangeRate). */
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
  /*
   * Part IV column 1: other U.S. tax years affected by this redetermination
   * besides the relation back year (for example, a foreign tax credit carryover
   * year under section 904(c)), as "MM/DD/YYYY" year-end dates
   * (irs-1116-schc-inst-2025::sec::purpose-of-schedule::b02, part-iv::b01;
   * 26 CFR 1.905-3(b)(1)(i)).
   */
  otherAffectedYears?: string[];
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

/*
 * One contested foreign tax: "a separate Form 7204 should be filed for each
 * tax" (irs-7204-inst-2025::sec::line-6c::b03), and one Part V row for each.
 * Column numbers are Schedule C Part V's; line numbers are Form 7204's.
 */
export interface ContestedForeignTaxValue {
  /*
   * Both forms. Column 1 and line 1: the relation back year (accrual basis) or
   * the year the tax was remitted (cash basis) (part-v::b01,
   * irs-7204-inst-2025::sec::line-1::b01). Form 7204 files on the return of
   * this year; Schedule C reports the contest on the later returns.
   */
  relationBackYearEnd: string;
  /*
   * The U.S. tax year in which the Form 7204 provisional credit election was
   * made (for an accrual-basis taxpayer filing Form 7204 on an amended return
   * for an earlier relation back year, this is later than column 1;
   * 26 CFR 1.905-1(d)(4)(iv)). Absent: taken as the year of relationBackYearEnd.
   */
  electionYear?: number;
  /* Column 2 and line 6b: the payor, or the taxpayer. */
  payorName: string;
  /* Column 4 and line 6d (and line 6c): the two-letter IRS country code ("GM" for Germany). */
  country: string;
  /*
   * Column 3 and line 6c: the reference ID, "used consistently from tax year to
   * tax year" (irs-7204-inst-2025::sec::line-6c::b02). Schedule C needs it.
   * Absent on the year of the election: Form 7204 builds it.
   */
  referenceId?: string;

  /* Schedule C Part V only: each one is needed there, and Form 7204 does not read it. */
  category?: ForeignIncomeCategory;
  categoryCountry?: string;
  /* Column 5: the contested tax claimed as a provisional credit, in dollars. */
  provisionalCredit?: number;
  /* Columns 6 and 7. */
  resolved?: boolean;
  /* Column 8, for a resolved contest. */
  dateResolved?: string;
  /* Columns 9 and 10, in dollars, for a resolved contest. Absent: none. */
  taxRefunded?: number;
  additionalTaxPaid?: number;

  /* Form 7204 only: each one is needed there, and Schedule C does not read it. */
  /*
   * The stated foreign taxes (foreign_tax.<slug>) that remitted this tax, one
   * for each remittance: line 6e takes their amounts in local currency and
   * their dates, and Form 1116 claims them. A later remittance of tax on income
   * already counted states grossIncome 0, so Form 1116 line 1a counts it once.
   */
  foreignTaxKeys?: string[];
  /* The ISO 4217 code of the local currency the tax was remitted in ("EUR"): line 6e's unit. */
  currency?: string;
  /*
   * Line 6a: the nature of the contest, the type of foreign tax and the venue,
   * and the income the tax relates to (irs-7204-inst-2025::sec::line-6a::b01).
   */
  description?: string;
  /* Line 6b: the payor's identifying number; for tax the taxpayer paid, the taxpayer's SSN. */
  payorIdNumber?: string;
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

/*
 * The provisional credit election for one contested tax (Form 7204): a boolean
 * fact next to the contest. True files Form 7204, false files none; it is never
 * a default.
 */
export function makeProvisionalCreditElectionKey(contestKey: string): string {
  return `${contestKey}.provisional_credit_election`;
}

/*
 * Whether the election was made on an earlier return: column 1 names a year
 * before taxYear. Schedule C Part V reports such a contest; every other
 * contest (this year, or a column 1 still to answer) is this return's Form 7204.
 */
export function electedOnEarlierReturn(
  value: Partial<ContestedForeignTaxValue>,
  taxYear: number,
): boolean {
  const isoDay = isoDayOf(value.relationBackYearEnd);
  return isoDay !== undefined && Number(isoDay.slice(0, 4)) < taxYear;
}

const isCapitalLetter = (character: string): boolean => character >= "A" && character <= "Z";

/* Line 6d and column 4 take a two-letter code. */
export function isTwoLetterCode(code: string | undefined): boolean {
  return code !== undefined && code.length === 2 && [...code].every(isCapitalLetter);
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
