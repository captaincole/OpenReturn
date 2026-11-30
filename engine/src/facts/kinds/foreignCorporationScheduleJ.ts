/*
 * Schedule J (Form 5471): the accumulated earnings and profits of a foreign
 * corporation, by kind, in its functional currency
 * (irs-5471-inst-2025::sec::schedule-j::b01). One fact per corporation,
 * attached to its foreign_corporation.<slug> fact as the part "schedule_j"
 * (makeForeignCorporationPartFactKey): foreign_corporation.<slug>.schedule_j.
 * It never restates the corporation; the header comes from the main fact.
 *
 * "Complete a separate Schedule J for each applicable separate category of
 * income" (::schedule-j::b01), so the fact lists the categories, each with its
 * own stated lines. The engine adds the TOTAL Schedule J itself
 * (::schedule-j::b03). Every amount is the filer's stated answer from the
 * corporation's books, as the form prints it: a decrease is a negative number
 * (line 9, "Report actual distributions as negative numbers", ::line-9-3::b01).
 * The lines the form figures (1c, 7, 14, column (f), and column (d) of lines
 * 2a, 5b and 13) are not stated. Line 3 is stated only for a corporation with
 * no separate Schedule H: when Schedule H files, line 3 is its line 5c
 * (irs-5471-inst-2025::sec::line-3-4::b01) and a stated line 3 is not read.
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

export const SCHEDULE_J_PART = "schedule_j";

/*
 * Line a: the separate category codes of the Instructions for Form 1118
 * (irs-1118-inst-2025::sec::code-category-of-income::b01), less the two that
 * have no Schedule J: foreign branch category income ("except foreign branch
 * category income", ::schedule-j::b02) and the section 951A category ("A
 * separate Schedule J should not be completed for the section 951A category",
 * ::schedule-j::b02), with their re-sourced-by-treaty codes.
 */
export type ScheduleJCategoryCode = "PAS" | "GEN" | "901j" | "RBT PAS" | "RBT GEN";

export const SCHEDULE_J_CATEGORY_CODES: readonly ScheduleJCategoryCode[] = [
  "PAS",
  "GEN",
  "901j",
  "RBT PAS",
  "RBT GEN",
];

/* The amount columns of Part I, in form order: (a) to (d), then (e)(i) to (e)(x). Column (f) is figured. */
export type ScheduleJColumn =
  | "a"
  | "b"
  | "c"
  | "d"
  | "e_i"
  | "e_ii"
  | "e_iii"
  | "e_iv"
  | "e_v"
  | "e_vi"
  | "e_vii"
  | "e_viii"
  | "e_ix"
  | "e_x";

/* The lines of Part I the filer states (1c, 7 and 14 are figured). */
export type ScheduleJEntryLine =
  "1a" | "1b" | "2a" | "2b" | "3" | "4" | "5a" | "5b" | "6" | "8" | "9" | "10" | "11" | "12" | "13";

/* One line's stated amounts by column, as printed (signed); a column with no amount is absent. */
export type ScheduleJLineAmounts = Partial<Record<ScheduleJColumn, number>>;

/* Part II, section 952(c)(2): the stated lines 1 to 3, as printed. Line 4 is figured. */
export interface ScheduleJRecapture {
  /* Line 1: the balance at the beginning of the year (last year's line 4). */
  beginningBalance?: number;
  /* Line 2: amounts subject to future recapture, zero or more. */
  additions?: number;
  /* Line 3: amounts recaptured this year, as printed: zero or less. */
  subtractions?: number;
}

/* One separate category's Schedule J. */
export interface ScheduleJCategory {
  code: ScheduleJCategoryCode;
  /* Line b, with code 901j: the two-letter country code of the sanctioned country (IRS.gov/CountryCodes). */
  sanctionedCountryCode?: string;
  lines: Partial<Record<ScheduleJEntryLine, ScheduleJLineAmounts>>;
  /* Part II for this category; absent when the corporation has no such account. */
  recapture?: ScheduleJRecapture;
}

export interface ForeignCorporationScheduleJValue {
  /*
   * The box at the top of Part I: the filer does not have all U.S.
   * shareholders' information to complete an amount in column (e)
   * (::part-i-accumulated-e-p-of-controlled-foreign::b01). Absent: not checked.
   */
  missingShareholderInformation?: boolean;
  /* The separate categories, in the order the copies print. */
  categories: ScheduleJCategory[];
}

export interface ForeignCorporationScheduleJFact {
  key: string;
  slug: string;
  value: ForeignCorporationScheduleJValue;
}

export function makeForeignCorporationScheduleJFactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, SCHEDULE_J_PART);
}

/* Every corporation's Schedule J answers, in the order recorded. */
export function getForeignCorporationScheduleJFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationScheduleJFact[] {
  return getForeignCorporationPartFacts(facts, SCHEDULE_J_PART).map((fact) => ({
    key: fact.key,
    slug: fact.slug,
    value: fact.value as ForeignCorporationScheduleJValue,
  }));
}
