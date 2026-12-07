/*
 * Schedule L (Form 1118), Foreign Tax Redeterminations, as the Form 1118
 * filer's own answers: one fact, corporate_ftc.schedule_l, next to the
 * filer's corporate_ftc.filer (corporateForeignTaxCredit.ts). "Any taxpayer
 * that has a foreign tax redetermination under section 905(c) must complete
 * this schedule" (irs-1118-schl-inst-2025::sec::who-must-file::b01): a
 * change in 2025 to a foreign tax that an earlier return took into account
 * (an accrued tax paid in another amount, an accrued tax not paid within 24
 * months, a tax refunded). No official document reports it.
 *
 * This is the corporate-style credit of Form 1118 (a corporation, or an
 * individual with a section 962 election). An individual's own foreign taxes
 * are Schedule C (Form 1116), with its own facts (foreignTaxRedetermination.ts),
 * which this fact never shares.
 *
 * Dates are "MM/DD/YYYY", as the form prints them. Amounts are as stated: U.S.
 * dollars unless the name says local or functional currency.
 */

import type { Form1118CategoryCode } from "./corporateForeignTaxCredit.js";

type FactRow = { key: string; value: unknown; category: string };

/* One payor entity, one relation back year, one change: a row of Part I or Part II. */
export interface Form1118RedeterminationRow {
  /* Part I for an increase in the tax accrued; Part II for a refund, a deemed refund or a lower final tax. */
  change: "increase" | "decrease";
  /* Column 1: the last day of the U.S. tax year the tax was first taken into account in (part-i::b01). */
  relationBackYearEnd: string;
  /* Columns 2a and 2b: the payor entity's name, and its EIN or reference ID number. */
  payorName: string;
  payorId: string;
  /*
   * Columns 2c and 2d: "If the payor entity is not a corporation", the
   * corporation that owns it (part-i::b01). Absent: the payor is a corporation.
   */
  owner?: { name: string; id: string };
  /*
   * Whose tax it is: the filer's own (paid by the filer, its branch or another
   * entity it owns that is not a corporation, Part III column 2), or a foreign
   * corporation's, which the filer is deemed to pay (section 960).
   */
  whoseTax: "filer" | "foreign_corporation";
  /* Column 3: the IRS country code of the country paid, or that refunded. */
  country: string;
  /*
   * Column 4: the day the additional tax was paid (Part I) or refunded (Part
   * II). Absent only under the 2-year rule on the filer's own tax: the engine
   * enters the day 24 months after column 1 (part-ii::b01).
   */
  date?: string;
  /* Column 5: the last day of the foreign tax year the tax relates to. */
  foreignTaxYearEnd: string;
  /* Column 6: the payor entity's income subject to tax, as reported on the foreign tax return. */
  payorIncomeSubjectToTax: number;
  /* Column 7: the additional tax, or the tax refunded or deemed refunded, in the local currency it is payable in. */
  amountInLocalCurrency: number;
  /*
   * Column 8: the amount in the functional currency of the QBU or foreign
   * corporation that accrued (or paid) it (part-i::b03, part-ii::b01). Stated
   * when that currency is neither the dollar nor the local currency.
   */
  amountInFunctionalCurrency?: number;
  /* Without column 8 stated: the functional currency is the dollar (column 10) or the local currency (column 7). */
  payorFunctionalCurrency?: "us_dollar" | "local";
  /*
   * Column 9: "the exchange rate originally used to convert the local
   * currency" (part-i::b03), in units of the local currency for one dollar
   * ("divide-by convention", reporting-exchange-rates-on-schedule-l::b01):
   * "0.9239". The engine's rate tables start in 2025, so it is stated.
   */
  originalExchangeRate: string;
  /* Column 11: the payor entity's tax in dollars on the original or amended return, before this change. */
  taxReportedOnOriginalReturn: number;
  /* Part I column 13: the Form 7204 reference ID number of a contested tax (part-i::b03). */
  contestedTaxReferenceId?: string;
  /* Part II column 13: the deemed refund of the section 905(c)(2) 2-year rule (part-ii::b02). */
  twoYearRule?: boolean;
  /* Column 14: the change decides anew whether the high-tax exception or exclusion applies (part-i::b04). */
  highTaxExceptionChanged?: boolean;
}

/*
 * What the original or amended return of one relation back year showed for
 * the category (Parts III and IV). Absent amounts: none on that return.
 */
export interface Form1118EarlierReturn {
  relationBackYearEnd: string;
  /* Part III column 3: direct section 901 and 903 taxes paid or accrued. */
  directTaxes: number;
  /* Columns 5, 7, 9, 11, 13 and 15. */
  inclusion951a1?: number;
  deemedPaid960a?: number;
  inclusion951A?: number;
  deemedPaid960d?: number;
  deemedPaid960b1?: number;
  deemedPaid902?: number;
  /* Column 16: the foreign tax credit claimed in the category. */
  creditClaimed: number;
  /* Part IV column 3: the total U.S. tax liability on that return. */
  usTaxLiability: number;
}

/* One contested foreign tax claimed as a provisional credit on an earlier Form 7204 (Part V). */
export interface Form1118ContestedTax {
  /* Column 1: the relation back year (accrual basis) or the year remitted (cash basis), as on Form 7204 line 1. */
  relationBackYearEnd: string;
  payorName: string;
  /* Column 3: the reference ID number reported on the Form 7204. */
  referenceId: string;
  country: string;
  /* Column 5: the amount provisionally claimed as a credit, in dollars. */
  provisionalCredit: number;
  /* Columns 6 and 7. */
  resolved: boolean;
  /* Columns 8 to 10, for a resolved contest. Absent amounts: none. */
  dateResolved?: string;
  taxRefunded?: number;
  additionalTaxPaid?: number;
}

export interface Form1118AffectedTaxYear {
  /* Part IV column 1: the last day of the other affected U.S. tax year ("MM/DD/YYYY"). */
  yearEnd: string;
  /* Part IV column 3: the total U.S. tax liability reported on that year's original or previously amended return. */
  usTaxLiability: number;
}

export interface Form1118ScheduleLValue {
  /* Line a: the separate category code, as on the Form 1118 this schedule relates to. */
  code: Form1118CategoryCode;
  /* Line b (901j) or line c (an RBT code): the two-letter country code. */
  country?: string;
  /* Line d: the election under Regulations section 1.905-5(e) has been or is being made. */
  poolingYearElection?: boolean;
  redeterminations: Form1118RedeterminationRow[];
  /* One for each relation back year of the redeterminations (and optionally other affected years). */
  earlierReturns: Form1118EarlierReturn[];
  /* Other affected tax years (e.g., carryover/carryback years) for Part IV. Absent: none. */
  otherAffectedYears?: Form1118AffectedTaxYear[];
  /* Absent: none. */
  contests?: Form1118ContestedTax[];
}

export interface Form1118ScheduleLFact {
  key: string;
  value: Form1118ScheduleLValue;
}

const CATEGORY = "foreign";
const SCHEDULE_L_PREFIX = "corporate_ftc.schedule_l.";

export const FORM_1118_SCHEDULE_L_KEY = "corporate_ftc.schedule_l";

export function makeForm1118ScheduleLFactKey(slug: string): string {
  return `${SCHEDULE_L_PREFIX}${slug}`;
}

export function isForm1118ScheduleLFactKey(key: string): boolean {
  if (key === FORM_1118_SCHEDULE_L_KEY) return true;
  const parts = key.split(".");
  return parts.length === 3 && key.startsWith(SCHEDULE_L_PREFIX) && parts[2] !== "";
}

/* The latest value of the unkeyed key, or undefined. */
export function getForm1118ScheduleLFact(
  facts: ReadonlyArray<FactRow>,
): Form1118ScheduleLValue | undefined {
  return facts
    .filter((row) => row.category === CATEGORY && row.key === FORM_1118_SCHEDULE_L_KEY)
    .at(-1)?.value as Form1118ScheduleLValue | undefined;
}

/* Every Schedule L fact (unkeyed or keyed by slug), preserving .at(-1) updates per key. */
export function getForm1118ScheduleLFacts(facts: ReadonlyArray<FactRow>): Form1118ScheduleLFact[] {
  const latest = new Map<string, Form1118ScheduleLValue>();
  facts
    .filter((row) => row.category === CATEGORY && isForm1118ScheduleLFactKey(row.key))
    .forEach((row) => latest.set(row.key, row.value as Form1118ScheduleLValue));
  return [...latest].map(([key, value]) => ({ key, value }));
}
