/*
 * Supplemental Part III Information Required To Be Reported: what goes in
 * its nine rows, in a fixed order, and how it is laid out. "When providing
 * any information in the Supplemental Part III Information Required To Be
 * Reported section, indicate the Section, column, row, and line for which the
 * information is being provided" (irs-926-inst-2025::sec::supplemental-part-iii::b01),
 * so each entry starts with the place it is for, on a row of its own.
 */

import { formatDollars } from "../../money.js";
import { itemRowsOf, type ItemRows } from "../8838/lines.js";
import type { CompleteTransfer } from "./answers.js";
import {
  SECTION_B_CATEGORY_NAMES,
  eligibleForTwentyYearInclusion,
  type CategoryLayout,
  type SectionB,
  type SectionBCategory,
  type SectionBRow,
  type SectionCRow,
} from "./lines.js";

/* Nine rows of 540 points at the form's 8-point font: about 120 characters each, room left for capitals. */
export const SUPPLEMENTAL_ROW_CHARACTERS = 120;
export const SUPPLEMENTAL_ROW_COUNT = 9;

/* A date as columns (a) print it: MM/DD/YYYY. */
export function dateText(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${month}/${day}/${year}`;
}

const dollars = (amount: number) => `$${formatDollars(amount)}`;

/* "provide the information in the same format as required for the row in the Section at issue" (supplemental-part-iii::b02). */
function sectionBRowText(category: SectionBCategory, row: SectionBRow): string {
  const columns = [
    `(a) ${row.transferDate === undefined ? "" : dateText(row.transferDate)}`,
    `(b) ${row.description}`,
    `(c) ${dollars(row.fairMarketValue)}`,
    `(d) ${dollars(row.basis)}`,
    ...(row.gain === undefined ? [] : [`(e) ${dollars(row.gain)}`]),
  ];
  return `Section B, ${SECTION_B_CATEGORY_NAMES[category]}, additional row: ${columns.join("; ")}`;
}

function sectionCRowText(row: SectionCRow): string {
  const columns = [
    `(a) ${row.transferDate === undefined ? "" : dateText(row.transferDate)}`,
    `(b) ${row.description}`,
    `(c) ${row.usefulLife ?? ""}`,
    `(d) ${dollars(row.armsLengthPrice)}`,
    `(e) ${dollars(row.basis)}`,
    `(f) ${dollars(row.incomeInclusion)}`,
  ];
  return `Section C, additional row: ${columns.join("; ")}`;
}

/* Line 11 "Yes": "for any stock or securities transferred, provide a general description of the corporation issuing the stock" (line-11-2::b01). */
function issuerEntries(transfer: CompleteTransfer, lineElevenYes: boolean): string[] {
  if (!lineElevenYes) return [];
  return transfer.property
    .filter((each) => each.kind === "stock_or_securities")
    .map((each) => `Line 11, issuer of ${each.description}: ${each.issuerDescription ?? ""}`);
}

/* Section C columns (d) and (f): "how you determined the arm's length price" and, above 0, "how you figured the income inclusion" (line-11-2::b03). */
function intangibleEntries(transfer: CompleteTransfer): string[] {
  return transfer.intangibles.flatMap((each) => [
    `Section C, column (d), ${each.description}: ${each.armsLengthPriceExplanation}`,
    ...(each.incomeInclusion > 0
      ? [`Section C, column (f), ${each.description}: ${each.incomeInclusionExplanation ?? ""}`]
      : []),
  ]);
}

/* Lines 14c and 14d with an eligible "Yes" on line 14c (line-14c-2::b01, line-14d::b01). */
function twentyYearEntries(transfer: CompleteTransfer): string[] {
  const inclusion = transfer.twentyYearInclusion;
  if (!eligibleForTwentyYearInclusion(transfer.intangibles) || inclusion?.chosen !== true) {
    return [];
  }
  return [
    `Line 14c: ${inclusion.rateExplanation ?? ""}`,
    `Line 14d: ${inclusion.estimateExplanation ?? ""}`,
  ];
}

/*
 * The entries in order: the general description of the transfer and of the
 * consideration (supplemental-part-iii::b01), line 11, the additional rows of
 * Sections B and C, Section C's columns (d) and (f), then lines 14c and 14d.
 */
export function supplementalEntries(
  transfer: CompleteTransfer,
  lineElevenYes: boolean,
  sectionB: SectionB,
  sectionC: CategoryLayout<SectionCRow>,
): string[] {
  const categories = Object.keys(sectionB) as SectionBCategory[];
  const additionalB = categories.flatMap((category) =>
    sectionB[category].additional.map((row) => sectionBRowText(category, row)),
  );
  return [
    `Description of the transfer: ${transfer.transferDescription}`,
    `Consideration received: ${transfer.considerationDescription}`,
    ...issuerEntries(transfer, lineElevenYes),
    ...additionalB,
    ...sectionC.additional.map(sectionCRowText),
    ...intangibleEntries(transfer),
    ...twentyYearEntries(transfer),
  ];
}

/*
 * Every row the entries need, each entry from a new row, past the nine rows
 * too. Each row holds at least one character, so the text never needs more
 * rows than it has characters.
 */
export function supplementalRowsOf(entries: string[]): string[] {
  const text = entries.join("\n");
  const widths = Array.from({ length: text.length + 1 }, () => SUPPLEMENTAL_ROW_CHARACTERS);
  const laid: ItemRows = itemRowsOf(text, widths);
  return laid.kind === "rows" ? laid.rows : [];
}
