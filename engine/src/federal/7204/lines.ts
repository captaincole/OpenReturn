/*
 * What Form 7204 prints where. The form has no arithmetic: line 6c is built
 * from line 1 and line 6d, line 6e adds the remittances in local currency, and
 * the rest is the return's identity or a stated answer (the contested tax
 * fact, facts/kinds/foreignTaxRedetermination.ts).
 */

import { isoDayOf } from "../../currency/rates.js";
import { isTwoLetterCode, type ContestedForeignTaxValue } from "../../facts/index.js";
import { formatDollars, roundDollars, sum, wholePart } from "../../money.js";

/*
 * Line 1: "enter the U.S. tax year in which the contested foreign income tax
 * was remitted" (cash basis), or "the U.S. tax year to which the contested
 * foreign income tax relates" (accrual basis) (irs-7204-inst-2025::sec::line-1::b01).
 * The engine prepares the calendar 2025 return, so both are the year that ends
 * December 31, 2025 (QUESTIONS.md item 1).
 */
export const TAX_YEAR_END = { month: "12", day: "31", year: "2025" } as const;

/* Line 1 as the contested tax fact states it (relationBackYearEnd, Schedule C Part V column 1). */
export const LINE_1_DATE = `${TAX_YEAR_END.month}/${TAX_YEAR_END.day}/${TAX_YEAR_END.year}`;

/* Line 6c, characters 1 to 6: the year and month of line 1 (irs-7204-inst-2025::sec::line-6c::b01). */
export const REFERENCE_YEAR_MONTH = `${TAX_YEAR_END.year}${TAX_YEAR_END.month}`;

/* Line 6c, characters 9 to 12: "a counting number in sequential order starting with "0001"". */
export const REFERENCE_COUNTER_DIGITS = 4;

/* Line 6c PDF widget limit and instructions max length. */
export const REFERENCE_ID_MAX_LENGTH = 12;

/*
 * Line 6c: "The reference ID number must be alphanumeric (defined below) and
 * no special characters or spaces are permitted" (irs-7204-inst-2025::sec::line-6c::b01, b02),
 * within the 12-character widget limit.
 */
export function isValidReferenceId(id: string | undefined): boolean {
  return id !== undefined && /^[A-Za-z0-9]{1,12}$/.test(id);
}

/*
 * Line 6c: 12 characters, the year and month of line 1, the country code, then
 * the counter (irs-7204-inst-2025::sec::line-6c::b01). The counter numbers the
 * contested taxes "under the same tax year, month, and country".
 */
export function referenceIdOf(countryCode: string, counter: number): string {
  return `${REFERENCE_YEAR_MONTH}${countryCode}${String(counter).padStart(REFERENCE_COUNTER_DIGITS, "0")}`;
}

/*
 * The counter of each contested tax, in order: 1 for the first of its country,
 * then 2, and so on. A counter whose reference ID is in `taken` (a stated one)
 * is skipped: "a reference ID number that uniquely identifies each contested
 * foreign income tax" (irs-7204-inst-2025::sec::line-6c::b01).
 */
export function referenceCounters(
  countryCodes: readonly string[],
  taken: ReadonlySet<string> = new Set(),
): number[] {
  const seen = new Map<string, number>();
  return countryCodes.map((code) => {
    let next = (seen.get(code) ?? 0) + 1;
    while (taken.has(referenceIdOf(code, next))) next += 1;
    seen.set(code, next);
    return next;
  });
}

const blank = (text: string | undefined): boolean => text === undefined || text.trim() === "";

/*
 * The answers of the contested tax fact that Form 7204 needs and that are not
 * given yet, by field name. Line 1 is this return's year end: a contest of an
 * earlier year is Schedule C's (facts electedOnEarlierReturn).
 */
export function missingContestAnswers(value: Partial<ContestedForeignTaxValue>): string[] {
  const needed: Array<[string, boolean]> = [
    ["relationBackYearEnd", value.relationBackYearEnd !== LINE_1_DATE],
    ["foreignTaxKeys", (value.foreignTaxKeys ?? []).length === 0],
    ["country", !isTwoLetterCode(value.country)],
    ["currency", blank(value.currency)],
    ["description", blank(value.description)],
    ["payorName", blank(value.payorName)],
    ["payorIdNumber", blank(value.payorIdNumber)],
  ];
  return needed.filter(([, isMissing]) => isMissing).map(([name]) => name);
}

/*
 * Line 6a has two rows. The counts leave room for capitals at the form's font;
 * the renderer shrinks a row that is still too wide.
 */
export const DESCRIPTION_ROWS = 2;
export const DESCRIPTION_ROW_CHARACTERS = 100;

/* The words of the text: a run of spaces, tabs or line breaks is one break. */
const wordsOf = (text: string): string[] =>
  text
    .replaceAll("\n", " ")
    .replaceAll("\t", " ")
    .split(" ")
    .filter((word) => word !== "");

/* The text laid out in rows of at most `width` characters; a longer word is cut at the width. */
export function rowsOf(text: string, width: number): string[] {
  const rows: string[] = [];
  let line = "";
  for (const word of wordsOf(text)) {
    let rest = word;
    while (rest.length > width) {
      if (line !== "") rows.push(line);
      rows.push(rest.slice(0, width));
      rest = rest.slice(width);
      line = "";
    }
    const joined = line === "" ? rest : `${line} ${rest}`;
    if (joined.length <= width) {
      line = joined;
    } else {
      rows.push(line);
      line = rest;
    }
  }
  if (line !== "") rows.push(line);
  return rows;
}

/* Line 6a: the two rows, or the number of rows the text needs when two do not hold it. */
export type Line6a = { kind: "rows"; rows: string[] } | { kind: "overflow"; rowsNeeded: number };

export function line6aOf(description: string): Line6a {
  const rows = rowsOf(description, DESCRIPTION_ROW_CHARACTERS);
  return rows.length <= DESCRIPTION_ROWS
    ? { kind: "rows", rows }
    : { kind: "overflow", rowsNeeded: rows.length };
}

/* One remittance: a stated foreign tax's amount in local currency and its date. */
export interface Remittance {
  amount: number;
  /* mm/dd/yyyy, as line 6e asks. */
  date: string;
}

/* Line 6e asks for each date as a valid calendar mm/dd/yyyy (irs-7204-face-2025::sec::face-page-1::b06). */
export function isRemittanceDate(text: string | undefined): boolean {
  return text !== undefined && text.trim() === text && isoDayOf(text) !== undefined;
}

const CENTS_PER_UNIT = 100;

/* An amount in local currency with its cents: 10000 → "10,000.00". */
export function localAmountText(amount: number): string {
  const cents = roundDollars(amount * CENTS_PER_UNIT);
  const units = wholePart(cents / CENTS_PER_UNIT);
  const rest = cents - units * CENTS_PER_UNIT;
  return `${formatDollars(units)}.${String(rest).padStart(2, "0")}`;
}

/*
 * Line 6e: "the amount of contested foreign income tax remitted, in local
 * currency, and the date(s) of the remittance(s)" (irs-7204-inst-2025::sec::line-6e::b01).
 * The first box takes the total with its currency; the continuation row takes
 * the dates, with each remittance's amount when there is more than one.
 */
export function line6eTotal(currency: string, remittances: readonly Remittance[]): string {
  return `${currency} ${localAmountText(sum(...remittances.map((each) => each.amount)))}`;
}

/*
 * The continuation row holds one row of text, as wide as a line 6a row. Each
 * date with its amount when they fit; else the dates alone (the first box has
 * the total); undefined when the dates alone do not fit, and the engine writes
 * no continuation statement.
 */
export function line6eDates(
  currency: string,
  remittances: readonly Remittance[],
): string | undefined {
  if (remittances.length === 1) return `Remitted ${remittances[0].date}`;
  const each = remittances.map(
    (remittance) => `${remittance.date} (${currency} ${localAmountText(remittance.amount)})`,
  );
  const withAmounts = `Remitted ${each.join("; ")}`;
  if (withAmounts.length <= DESCRIPTION_ROW_CHARACTERS) return withAmounts;
  const datesOnly = `Remitted ${remittances.map((remittance) => remittance.date).join(", ")}`;
  return datesOnly.length <= DESCRIPTION_ROW_CHARACTERS ? datesOnly : undefined;
}

/*
 * The reason boxes: the accrual box for a taxpayer who claims the credit on the
 * accrual basis, the cash box otherwise (irs-7204-inst-2025::sec::specific-instructions::b01).
 * The basis is Form 1116's: Part II box (k) "Accrued" or box (j) "Paid".
 */
export function reasonBoxes(claimAccrued: boolean): { accrual?: true; cash?: true } {
  return claimAccrued ? { accrual: true } : { cash: true };
}

/*
 * The address: "Include the suite, room, or other unit number after the street
 * address" (irs-7204-inst-2025::sec::specific-instructions::b01).
 */
export function streetLine(
  street: string | undefined,
  apt: string | undefined,
): string | undefined {
  if (!street) return undefined;
  return apt ? `${street} ${apt}` : street;
}

export function cityLine(
  city: string | undefined,
  state: string | undefined,
  zip: string | undefined,
): string | undefined {
  if (!city || !state || !zip) return undefined;
  return `${city}, ${state} ${zip}`;
}
