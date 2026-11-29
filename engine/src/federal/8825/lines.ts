import type {
  EntityRentalEntityValue,
  EntityRentalExpenses,
  EntityRentalPropertyValue,
} from "../../facts/index.js";
import { numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";

/*
 * Form 8825's own arithmetic (irs-8825-face-2025::sec::face-page-1::b01–b03).
 * Every amount is a stated answer of the entity, rounded to the whole dollar;
 * a total adds the rounded lines.
 */

export type ExpenseKey = keyof EntityRentalExpenses;

/* Lines 3 to 17 in form order. Lines 15 and 16 are "Reserved for future use" and shaded (face-page-1::b02). */
export const EXPENSE_LINES: ReadonlyArray<{ line: string; key: ExpenseKey }> = [
  { line: "3", key: "advertising" },
  { line: "4", key: "autoAndTravel" },
  { line: "5", key: "cleaningAndMaintenance" },
  { line: "6", key: "commissions" },
  { line: "7", key: "insurance" },
  { line: "8", key: "interest" },
  { line: "9", key: "legalAndProfessionalFees" },
  { line: "10", key: "realEstateTaxes" },
  { line: "11", key: "repairs" },
  { line: "12", key: "utilities" },
  { line: "13", key: "wagesAndSalaries" },
  { line: "14", key: "depreciation" },
  { line: "17", key: "otherDeductions" },
];

/* Page 1 holds properties A to D; each page 2 holds four more (irs-8825-inst-2025::sec::general-instructions::b01). */
export const PROPERTIES_PER_PAGE = 4;

/* Line 1 column (b) codes 1 to 8 (irs-8825-inst-2025::sec::line-1::b02). */
const LOWEST_TYPE_CODE = 1;
const HIGHEST_TYPE_CODE = 8;
const OTHER_TYPE_CODE = 8;

/* The property-letter box on page 2 holds two characters (catalog maxLength 2). */
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MOST_LETTERED = LETTERS.length + LETTERS.length * LETTERS.length;

/* One property's column of lines 2a to 19. */
export interface PropertyColumn {
  line2a: number;
  line2b?: number;
  line2c: number;
  expenses: Partial<Record<ExpenseKey, number>>;
  line18?: number;
  line19: number;
}

/*
 * Line 2c "Add lines 2a and 2b"; line 18 "Add lines 3 through 17"; line 19
 * "Subtract line 18 from line 2c" (face-page-1::b01, ::b02).
 */
export function propertyColumn(value: EntityRentalPropertyValue): PropertyColumn {
  const line2a = roundDollars(value.grossRents);
  const line2b = roundDollars(numberOrBlank(value.otherIncome));
  const line2c = line2a + sum(line2b);
  const expenses: Partial<Record<ExpenseKey, number>> = {};
  for (const { key } of EXPENSE_LINES) {
    const amount = roundDollars(numberOrBlank(value.expenses?.[key]));
    if (amount !== undefined) expenses[key] = amount;
  }
  const line18 = sumOrBlank(...Object.values(expenses));
  return { line2a, line2b, line2c, expenses, line18, line19: line2c - sum(line18) };
}

/* Lines 20a to 23, once, on page 1. */
export interface Form8825Totals {
  line20a?: number;
  line20b?: number;
  line21?: number;
  line22a?: number;
  line23?: number;
}

/*
 * Line 20a adds every line 2c and line 20b every line 18, "the combined totals
 * from all pages" (irs-8825-inst-2025::sec::general-instructions::b01). Line 21
 * is the entity's Form 4797 amount and line 22a the K-1 amounts of line 22b,
 * cents kept and the total rounded. Line 23 "Combine lines 20a through 22a":
 * line 20b prints inside the form's parentheses, so it is subtracted
 * (face-page-1::b02, ::b03; QUESTIONS.md).
 */
export function form8825Totals(
  columns: ReadonlyArray<PropertyColumn>,
  entity: EntityRentalEntityValue,
): Form8825Totals {
  const line20a = sumOrBlank(...columns.map((column) => column.line2c));
  const line20b = sumOrBlank(...columns.map((column) => column.line18));
  const line21 = roundDollars(numberOrBlank(entity.form4797RentalGain));
  const sources = entity.passThroughSources ?? [];
  const line22a = roundDollars(sumOrBlank(...sources.map((source) => source.netRentalIncome)));
  const line23 = sumOrBlank(line20a, line20b === undefined ? undefined : -line20b, line21, line22a);
  return { line20a, line20b, line21, line22a, line23 };
}

/* The letter of the property at a 0-based index: A to Z, then AA to ZZ; undefined past ZZ. */
export function propertyLetter(index: number): string | undefined {
  if (index < 0 || index >= MOST_LETTERED) return undefined;
  if (index < LETTERS.length) return LETTERS[index];
  const rest = index - LETTERS.length;
  const first = (rest - (rest % LETTERS.length)) / LETTERS.length;
  return `${LETTERS[first]}${LETTERS[rest % LETTERS.length]}`;
}

/* The page 2 copies the properties need: properties past the fourth, four to a page; at least one. */
export function pageTwoCount(propertyCount: number): number {
  const beyondPageOne = Math.max(0, propertyCount - PROPERTIES_PER_PAGE);
  const remainder = beyondPageOne % PROPERTIES_PER_PAGE;
  const pages = (beyondPageOne - remainder) / PROPERTIES_PER_PAGE + (remainder > 0 ? 1 : 0);
  return Math.max(1, pages);
}

/* Column (b) is a code 1 to 8; code 8 "Other" needs its description. */
export function isPropertyTypeComplete(value: EntityRentalPropertyValue): boolean {
  const code = value.propertyType;
  if (!Number.isInteger(code) || code < LOWEST_TYPE_CODE || code > HIGHEST_TYPE_CODE) return false;
  return code !== OTHER_TYPE_CODE || (value.otherTypeDescription ?? "").trim() !== "";
}

/*
 * DECISION (2026-11-28, by the author, 8825-1): column (b) code 8 prints with its
 * description, and column (c) prints each code with its description, on the
 * form. The face allows either place: "include description with the code on
 * Form 8825 or on a separate statement" and "include relevant supplementary
 * description on Form 8825 or on a separate statement" (irs-8825-face-2025::sec::face-page-2::b02;
 * irs-8825-inst-2025::sec::line-1::b02). The engine
 * writes no statements, so the form is the one place it can print them.
 */
export function propertyTypeText(value: EntityRentalPropertyValue): string {
  const description = (value.otherTypeDescription ?? "").trim();
  return value.propertyType === OTHER_TYPE_CODE && description !== ""
    ? `${OTHER_TYPE_CODE} ${description}`
    : `${value.propertyType}`;
}

/* Column (c): each code with its description (DECISION 8825-1 above); blank with none. */
export function otherInformationText(value: EntityRentalPropertyValue): string | undefined {
  const entries = value.otherInformation ?? [];
  if (entries.length === 0) return undefined;
  return entries
    .map((entry) => {
      const description = (entry.description ?? "").trim();
      return description === "" ? entry.code : `${entry.code} ${description}`;
    })
    .join("; ");
}
