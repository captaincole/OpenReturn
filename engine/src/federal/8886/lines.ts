/*
 * What Form 8886 prints where. The form computes no tax: every content line
 * is a stated answer of one reportable transaction
 * (facts/kinds/reportableTransaction.ts). This file holds the few rules that
 * are not a copy of an answer: the statement numbers of item A, the header
 * name, whole dollars, the rows of the descriptions, and how many entries a
 * line has room for.
 */

import { roundDollars } from "../../money.js";

/* Item B: "Enter the form number and year of the tax return with which this Form 8886 is filed (for example, Form 1040)" (irs-8886-inst-2025::sec::item-b::b01). */
export const TAX_RETURN_FORM = "Form 1040";
/* Item B: "If the tax return has a calendar tax year, enter the year shown on the return" (item-b::b01). */
export const FORM_TAX_YEAR = 2025;

/*
 * Line 1b is a 208.8-point box (f1_12): six comma-separated YYYY years
 * (34 characters) fill about three quarters of the box, matching the
 * description rows' fill margin. More distinct years need "See Additional List"
 * and an attached list (irs-8886-inst-2025::sec::line-1b::b01).
 */
export const LINE_1B_MAX_YEARS = 6;

/* Line 5 has two entity columns: "Attach additional sheets for more than two entities" (line-5::b01). */
export const ENTITY_COLUMNS = 2;
/* Line 6 has rows a and b: "(Attach additional sheets, if necessary.)" (irs-8886-face-2025::sec::face-page-1::b02). */
export const FEE_RECIPIENT_ROWS = 2;
/* Line 8 has rows a and b: "Attach additional sheets, if necessary" (face-page-2::b02). */
export const PARTY_ROWS = 2;

/* Line 5d: "Enter 'none' if Schedule K-1 was not received" (line-5::b01). */
export const NO_SCHEDULE_K1 = "none";

/* The rows the paper has for each description (the blank form: 7 for line 7e and 8a, 6 for 8b). */
export const LINE_7E_ROWS = 7;
export const LINE_8A_DESCRIPTION_ROWS = 7;
export const LINE_8B_DESCRIPTION_ROWS = 6;

/*
 * Characters that fit on a row. Each row is a 540-point box; line 7e prints at
 * 9 points and line 8 at 8 points. A row of mixed-case text at these counts
 * fills about three quarters of the box in the rendered PDF (the vasha
 * scenario), which leaves room for capitals; the renderer shrinks a row that
 * is still too wide.
 */
export const LINE_7E_ROW_CHARACTERS = 115;
export const PARTY_ROW_CHARACTERS = 125;

/*
 * Item A: "If you file more than one Form 8886 with your return, sequentially
 * number each of these forms and enter the statement number for this Form
 * 8886 (for example, statement number 1 of 3)" (item-a::b01). With one form,
 * both boxes stay blank.
 */
export function statementNumber(
  copyIndex: number,
  formCount: number,
): { number: number; of: number } | undefined {
  return formCount > 1 ? { number: copyIndex + 1, of: formCount } : undefined;
}

/* Fees, line 7b and line 7d in whole dollars, rounded to the nearest dollar. */
export const wholeDollars = (amount: number | undefined): number | undefined =>
  amount === undefined ? undefined : roundDollars(amount);

/* One person as "individuals enter last name, first name, middle initial" (face-page-1::b01). */
export function lastNameFirst(
  first: string | undefined,
  last: string | undefined,
  middleInitial?: string,
): string | undefined {
  if (!first || !last) return undefined;
  return middleInitial ? `${last}, ${first} ${middleInitial}` : `${last}, ${first}`;
}

/* A person's names as the header takes them. */
export interface PersonName {
  first?: string;
  middleInitial?: string;
  last?: string;
}

/*
 * "Name(s) shown on return": the taxpayer, then on a joint return " & " and
 * the spouse. A spouse with the same last name prints first name and initial
 * only (QUESTIONS.md item 2). Undefined while a name it needs is missing.
 */
export function namesShownOnReturn(
  taxpayer: PersonName,
  spouse: PersonName | undefined,
): string | undefined {
  const first = lastNameFirst(taxpayer.first, taxpayer.last, taxpayer.middleInitial);
  if (first === undefined || spouse === undefined) return first;
  if (!spouse.first || !spouse.last) return undefined;
  const sameLast = spouse.last === taxpayer.last;
  const second = sameLast
    ? [spouse.first, spouse.middleInitial].filter(Boolean).join(" ")
    : lastNameFirst(spouse.first, spouse.last, spouse.middleInitial);
  return `${first} & ${second}`;
}

/* A paragraph's words: tabs count as spaces, and a run of spaces is one break. */
const wordsOf = (paragraph: string): string[] =>
  paragraph
    .replaceAll("\t", " ")
    .split(" ")
    .map((word) => word.trim())
    .filter((word) => word !== "");

/*
 * Adds one word to the row being filled: a word that does not fit starts the
 * next row, and a word longer than a whole row is cut at the row's width.
 * Returns the row still being filled; full rows go into `rows`.
 */
function placeWord(rows: string[], current: string, word: string, width: number): string {
  let line = current;
  let rest = word;
  while (rest !== "") {
    const joined = line === "" ? rest : `${line} ${rest}`;
    if (joined.length <= width) return joined;
    if (line !== "") {
      rows.push(line);
      line = "";
    } else {
      rows.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
  }
  return line;
}

/* The text in rows of `width` characters; a line break starts a new row, and an empty paragraph takes none. */
export function textRows(text: string, width: number): string[] {
  const rows: string[] = [];
  for (const paragraph of text.split("\n")) {
    const last = wordsOf(paragraph).reduce((line, word) => placeWord(rows, line, word, width), "");
    if (last !== "") rows.push(last);
  }
  return rows;
}

/* A description laid over the paper's rows, or how many rows it needs when they do not hold it. */
export type DescriptionRows =
  { kind: "rows"; rows: string[] } | { kind: "overflow"; rowsNeeded: number };

export function descriptionRows(text: string, width: number, rowCount: number): DescriptionRows {
  const rows = textRows(text, width);
  return rows.length <= rowCount
    ? { kind: "rows", rows }
    : { kind: "overflow", rowsNeeded: rows.length };
}

/*
 * DECISION (2026-11-28, by the author): how line 5c prints an entity's EIN.
 * The instructions: "On line 5c, enter the entity's EIN (if known). Use
 * hyphens when entering the EIN" (irs-8886-inst-2025::sec::line-5::b01).
 * The official fillable form (Rev. December 2019): the two line 5c boxes
 * (f1_18, f1_19) take at most 9 characters, while every other identifying
 * number box on the form (the header, lines 6 and 8) takes 11, room for the
 * hyphens. The engine prints the nine digits with no hyphen, because a
 * 10-character "XX-XXXXXXX" does not fit the box the IRS made for it.
 * QUESTIONS.md, "Two texts conflict"; docs/rule-decisions.md row A178.
 */
const DIGITS = "0123456789";
export const einDigits = (ein: string | undefined): string | undefined =>
  ein === undefined ? undefined : [...ein].filter((char) => DIGITS.includes(char)).join("");
