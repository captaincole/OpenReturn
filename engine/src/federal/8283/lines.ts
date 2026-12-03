/*
 * Form 8283 from the noncash gift facts: the plan of the return's forms
 * (which gifts each section lists, copies.ts), the Section A columns, and the
 * columns a Section A row may leave blank. Pure functions; the resolver and
 * the bindings read them. The deduction itself is in deduction.ts.
 */

import type { NoncashGiftFact } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { buildCopies, type Form8283Copy } from "./copies.js";
import { isVarious, parseMonthYear, parseUsDate } from "./dates.js";
import { NO_TERMS, SMALL_GIFT_LIMIT, testedAmount, type GiftTerms } from "./deduction.js";
import { sortRows, type Form8283Row } from "./rows.js";

export { ROWS_PER_FORM, type Form8283Copy } from "./copies.js";
export {
  giftDeduction,
  heldMoreThanOneYear,
  NO_TERMS,
  reducedByStateTaxCredit,
  SMALL_GIFT_LIMIT,
  STATE_TAX_CREDIT_SAFE_HARBOR_RATE,
  type GiftTerms,
} from "./deduction.js";
export { needsSectionB, SECTION_A_LIMIT, type Form8283Row } from "./rows.js";

/* The form's header: "a total deduction of over $500 for all contributed property". */
export const MUST_FILE_OVER = 500;
/* line-1::b01: a VIN is 17 characters; a shorter one is padded with zeros on the left. */
export const VIN_LENGTH = 17;

export type Column = "b" | "e" | "f" | "g" | "h";

export interface Form8283Plan {
  /* The deductions of the year's gifts, before rounding; undefined while one waits. Schedule A line 12. */
  total: number | undefined;
  /* The total the must-file test reads: a waiting deduction counts at its FMV (the most it can be). */
  mustFileTotal: number;
  /* The fact keys of the gifts of earlier years listed for their carryover (they file the form). */
  carryoverFactKeys: string[];
  /* Section A rows, in the order the gifts were recorded. */
  rows: Form8283Row[];
  /* Section B rows, in the order the gifts were recorded. */
  sectionBRows: Form8283Row[];
  /* The fact keys of the Section B rows. */
  sectionBFactKeys: string[];
  /* The printed forms (copies.ts); one empty form when no gift is listed. */
  copies: Form8283Copy[];
}

/* A gift of an earlier year, listed again for its carryover; its deduction is in charitable.carryover. */
export const isCarryoverGift = (fact: NoncashGiftFact): boolean =>
  fact.gift.carriedOverFromYear !== undefined;

/* The gifts made in the year: every gift fact but those listed for a carryover. */
export const giftsOfTheYear = (facts: NoncashGiftFact[]): NoncashGiftFact[] =>
  facts.filter((fact) => !isCarryoverGift(fact));

/*
 * The forms list every gift fact; the totals count only the year's gifts.
 * A gift of an earlier year deducts on Schedule A line 13 through
 * `charitable.carryover`, so line 12 never counts it twice.
 */
export function form8283Plan(facts: NoncashGiftFact[], terms: GiftTerms = NO_TERMS): Form8283Plan {
  const { sectionA, sectionB } = sortRows(facts, terms);
  const ofTheYear = new Set(giftsOfTheYear(facts).map((fact) => fact.factKey));
  const deductions = [...sectionA, ...sectionB]
    .filter((row) => ofTheYear.has(row.factKey))
    .map((row) => row.deduction);
  const tested = facts.filter((fact) => ofTheYear.has(fact.factKey));
  return {
    total: deductions.some((amount) => amount === undefined) ? undefined : sum(...deductions),
    mustFileTotal: sum(...tested.map((fact) => testedAmount(fact.gift, terms))),
    carryoverFactKeys: facts.filter(isCarryoverGift).map((fact) => fact.factKey),
    rows: sectionA,
    sectionBRows: sectionB,
    sectionBFactKeys: sectionB.map((row) => row.factKey),
    copies: buildCopies(sectionA, sectionB),
  };
}

/* Schedule A line 12 from the gift facts: undefined when there are none, or while one waits. */
export function noncashGiftsTotal(
  facts: NoncashGiftFact[],
  terms: GiftTerms = NO_TERMS,
): number | undefined {
  if (giftsOfTheYear(facts).length === 0) return undefined;
  return roundDollars(form8283Plan(facts, terms).total);
}

/* Column (a): the donee's name and address on one line. */
export function doneeNameAndAddress(row: Form8283Row): string {
  const { name, street, city, state, zip } = row.gift.donee;
  return `${name}, ${street}, ${city}, ${state} ${zip}`;
}

/*
 * Column (b): the VIN, unless Form 1098-C is attached; zeros fill it to 17
 * characters on the left (line-1::b01). A blank VIN is no VIN: missing.
 */
export function vehicleIdentificationNumber(row: Form8283Row): string | undefined {
  const vehicle = row.gift.vehicle;
  if (row.gift.propertyType !== "vehicle" || !vehicle || vehicle.acknowledgmentAttached) {
    return undefined;
  }
  const vin = vehicle.vin?.trim();
  return vin ? vin.padStart(VIN_LENGTH, "0") : undefined;
}

const twoDigits = (value: number) => String(value).padStart(2, "0");

const isPublicSecurity = (row: Form8283Row) => row.gift.propertyType === "publicly_traded_security";

/* A date acquired as the form asks for it: month and year (mo., yr.), or "Various". */
export function monthAndYear(date: string | undefined): string | undefined {
  if (date === undefined) return undefined;
  if (isVarious(date)) return date.trim();
  const parsed = parseUsDate(date) ?? parseMonthYear(date);
  return parsed && `${twoDigits(parsed.month)}/${parsed.year}`;
}

/*
 * Column (e), month and year (line-1::b03–b04), or "Various". A publicly
 * traded security prints it only when held more than 12 months.
 */
export function dateAcquiredColumn(row: Form8283Row): string | undefined {
  if (isPublicSecurity(row) && row.heldMoreThanOneYear !== true) return undefined;
  return monthAndYear(row.gift.dateAcquired);
}

/*
 * Column (g) (line-1::b04): not for a publicly traded security held more than
 * 12 months, "unless you elect to limit your deduction cost basis. See section
 * 170(b)(1)(C)(iii)".
 */
const basisLeftBlank = (row: Form8283Row): boolean =>
  isPublicSecurity(row) && row.heldMoreThanOneYear === true && !row.basisElection;

export function costBasisColumn(row: Form8283Row): number | undefined {
  if (basisLeftBlank(row)) return undefined;
  return roundDollars(row.gift.costBasis);
}

/*
 * The columns the row must print and has no value for. Columns (e), (f) and
 * (g) are required only over $500 for the item or its group of similar items
 * (the form's note; line-1::b03), and (e) and (g) not where the security rule
 * leaves them blank. A smaller gift prints what its fact gives.
 */
export function missingColumns(row: Form8283Row): Column[] {
  const missing: Column[] = [];
  const vehicle = row.gift.vehicle;
  const vinNeeded = row.gift.propertyType === "vehicle" && vehicle?.acknowledgmentAttached !== true;
  if (vinNeeded && vehicleIdentificationNumber(row) === undefined) missing.push("b");
  if (row.groupDeduction > SMALL_GIFT_LIMIT) {
    const shortHeldSecurity = isPublicSecurity(row) && row.heldMoreThanOneYear === false;
    if (!shortHeldSecurity && dateAcquiredColumn(row) === undefined) missing.push("e");
    if (!row.gift.howAcquired?.trim()) missing.push("f");
    if (!basisLeftBlank(row) && costBasisColumn(row) === undefined) missing.push("g");
  }
  if (row.deduction === undefined) missing.push("h");
  return missing;
}
