/*
 * The text of Form 8838-P line 5 for one contribution, and its date boxes.
 * The rows of line 5b and line 5c hold what fits the paper; a longer text is
 * an overflow, because the engine writes no additional statement.
 */

import type {
  ParsedSection721cContribution,
  Section721cDate,
  Section721cTierPartnership,
} from "../../facts/index.js";

/*
 * The characters a row holds, at the widget's 8-point Helvetica: line 5b's
 * first row is 336 points wide, its second 511, and line 5c's row 511.
 */
export const LINE_5B_FIRST_ROW_CHARACTERS = 64;
export const LINE_5B_SECOND_ROW_CHARACTERS = 98;
export const LINE_5C_CHARACTERS = 98;

/* A date box: "month", "day" or "year" as the form prints them (12, 31, 2025). */
export type DateBox = "month" | "day" | "year";

export const dateBox = (date: Section721cDate | undefined, box: DateBox): string | undefined =>
  date === undefined ? undefined : String(date[box]);

const twoDigits = (part: number): string => (part < 10 ? `0${part}` : String(part));

/* Line 5a: "Date of contribution", MM/DD/YYYY. */
export const contributionDateText = (date: Section721cDate): string =>
  `${twoDigits(date.month)}/${twoDigits(date.day)}/${date.year}`;

/*
 * Line 5b: each property, and "For each section 721(c) property, indicate
 * whether the gain deferral method is being applied"
 * (irs-8838p-form-2025::sec::line-5::b01).
 */
export function propertiesText(value: ParsedSection721cContribution): string {
  return value.properties
    .map(
      (property) =>
        `${property.description ?? ""} (gain deferral method ${property.gainDeferralMethod === true ? "applied" : "not applied"})`,
    )
    .join("; ");
}

export type Rows = { kind: "rows"; rows: string[] } | { kind: "overflow"; rowsNeeded: number };

/*
 * Words laid over rows of the given widths, a word never split. A row past
 * the last width uses the last width; more rows than widths is an overflow.
 */
export function laidOverRows(text: string, widths: readonly number[]): Rows {
  const rows: string[] = [];
  for (const word of text.split(" ").filter((part) => part !== "")) {
    const width = widths[Math.min(rows.length - 1, widths.length - 1)] ?? 0;
    const current = rows[rows.length - 1];
    if (current !== undefined && current.length + 1 + word.length <= width) {
      rows[rows.length - 1] = `${current} ${word}`;
    } else {
      rows.push(word);
    }
  }
  return rows.length <= widths.length
    ? { kind: "rows", rows }
    : { kind: "overflow", rowsNeeded: rows.length };
}

/* Line 5b's two rows. */
export const propertyRows = (value: ParsedSection721cContribution): Rows =>
  laidOverRows(propertiesText(value), [
    LINE_5B_FIRST_ROW_CHARACTERS,
    LINE_5B_SECOND_ROW_CHARACTERS,
  ]);

const named = (name: string | undefined, identifyingNumber: string | undefined): string =>
  identifyingNumber === undefined ? (name ?? "") : `${name ?? ""}, ${identifyingNumber}`;

const tierText = (tier: Partial<Section721cTierPartnership>): string =>
  `${tier.tier ?? ""}-tier partnership ${named(tier.name, tier.identifyingNumber)}`;

/*
 * Line 5c: "Name of section 721(c) partnership ... and identifying number, if
 * any" (irs-8838p-form-2025::sec::face-page-1::b02), then each upper- and
 * lower-tier partnership under the tiered partnership rules (line-5c::b01).
 */
export function partnershipText(value: ParsedSection721cContribution): string {
  const partnership = named(value.partnershipName, value.partnershipIdentifyingNumber);
  return [partnership, ...value.tieredPartnerships.map(tierText)].join("; ");
}
