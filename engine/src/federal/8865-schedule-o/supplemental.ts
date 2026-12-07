/*
 * "Supplemental Information Required To Be Reported": what goes on its four
 * lines, in a fixed order. "Enter any information from Part I that is
 * required to be reported in greater detail. Identify the applicable column
 * number next to the information entered in this section"
 * (irs-8865-inst-2025::sec::line-3::b01), so each entry starts with the place
 * it is for.
 */

import type { ForeignPartnershipTransferAnswers, ScheduleOInterests } from "../../facts/index.js";
import { formatDollars, roundToPlaces, sum } from "../../money.js";
import type { PartnershipAnswers } from "./answers.js";
import {
  PART_I_ROWS,
  gainDeferralAppliesToTransfer,
  type PartI,
  type PartIRow,
  type Transfer,
} from "./lines.js";

/* Four lines of 540 points at the form's 8-point font: about 120 characters each. */
export const SUPPLEMENTAL_LINE_CHARACTERS = 120;
export const SUPPLEMENTAL_LINE_COUNT = 4;

/* Line 3 prints the percent before its "%": at most two decimal places (QUESTIONS.md, item 9). */
const PERCENT_PLACES = 2;
export const percentText = (percent: number): string =>
  String(roundToPlaces(percent, PERCENT_PLACES));

/*
 * Line 3: "To the extent your capital interest ... differs from any of your
 * profit, loss, or deduction interests in the partnership at that time, enter
 * in the supplemental information below your interests, by percentage, in the
 * profit, loss, and deductions at that time" (line-3::b01).
 */
function interestEntry(line: string, interests: ScheduleOInterests | undefined): string[] {
  if (interests === undefined) return [];
  const others = [
    ["profits", interests.profits],
    ["losses", interests.losses],
    ["deductions", interests.deductions],
  ] as const;
  const differs = others.some(([, value]) => value !== undefined && value !== interests.capital);
  if (!differs) return [];
  const parts = others.map(
    ([name, value]) => `${name} ${percentText(value ?? interests.capital)}%`,
  );
  return [`${line}: ${parts.join(", ")}`];
}

/* Each printed row with the catalog's row number. */
function numberedRows(rows: PartI): Array<{ row: PartIRow; number: number | undefined }> {
  const kinds = Object.keys(PART_I_ROWS) as Array<keyof PartI>;
  return kinds.flatMap((kind) =>
    rows[kind].map((row, index) => ({ row, number: PART_I_ROWS[kind][index] })),
  );
}

const rowLabel = (number: number | undefined) =>
  number === undefined ? "an additional row" : `row ${number}`;

/* "Provide a general description of each item of property in the Supplemental Information" (part-i-4::b01). */
function descriptionEntries(rows: PartI, transfers: Transfer[]): string[] {
  const descriptions = numberedRows(rows).flatMap(({ row, number }) => {
    const [index] = row.transferIndexes;
    const general =
      row.transferIndexes.length === 1 ? transfers[index].generalDescription : undefined;
    return general === undefined ? [] : [`${rowLabel(number)}, ${general}`];
  });
  return descriptions.length === 0 ? [] : [`Column (b): ${descriptions.join("; ")}`];
}

/*
 * "describe any section 721(c) property contributed to a section 721(c)
 * partnership and identify whether the gain deferral method is applied"
 * (line-3::b02; 26 CFR 1.721(c)-3(b), 1.721(c)-6(b)(3)(iv)). Deferred and
 * non-deferred properties are reported separately.
 */
function section721cEntry(rows: PartI, transfers: Transfer[], owner: PartnershipAnswers): string[] {
  if (!owner.section721cPartnership) return [];
  const deferred: string[] = [];
  const notDeferred: string[] = [];
  for (const { row, number } of numberedRows(rows)) {
    const matching = row.transferIndexes
      .map((index) => transfers[index])
      .filter((transfer) => transfer.section721cProperty === true);
    if (matching.length === 0) continue;
    const label = rowLabel(number);
    if (
      matching.some((transfer) =>
        gainDeferralAppliesToTransfer(transfer, owner.gainDeferralApplied),
      )
    ) {
      deferred.push(label);
    } else {
      notDeferred.push(label);
    }
  }
  const entries: string[] = [];
  if (deferred.length > 0) {
    entries.push(
      `Section 721(c) property: ${deferred.join(", ")}; the gain deferral method is applied`,
    );
  }
  if (notDeferred.length > 0) {
    entries.push(
      `Section 721(c) property: ${notDeferred.join(", ")}; the gain deferral method is not applied`,
    );
  }
  return entries;
}

/*
 * The rows whose transfer section 904(f)(3) or (f)(5)(F) recognizes gain on,
 * each with its gain, for Part III's attached statement ("attach a statement
 * identifying the transfer and the amount of gain recognized",
 * irs-8865-inst-2025::sec::part-iii-3::b01). The statement is not Part I
 * detail, so it does not go on these lines; the engine does not write it.
 */
export function foreignLossRows(rows: PartI, foreignLossGains: number[]): string[] {
  return numberedRows(rows).flatMap(({ row, number }) => {
    const gain = sum(...row.transferIndexes.map((index) => foreignLossGains[index]));
    return gain > 0 ? [`${rowLabel(number)}, $${formatDollars(gain)}`] : [];
  });
}

/* Every entry, in the form's order. */
export function supplementalEntries(
  answers: ForeignPartnershipTransferAnswers,
  rows: PartI,
  owner: PartnershipAnswers,
): string[] {
  const transfers = answers.transfers as Transfer[];
  const wider = answers.widerTransaction;
  return [
    ...interestEntry("Line 3(a)", answers.interestsBefore as ScheduleOInterests | undefined),
    ...interestEntry("Line 3(b)", answers.interestsAfter as ScheduleOInterests | undefined),
    ...descriptionEntries(rows, transfers),
    ...section721cEntry(rows, transfers, owner),
    ...(wider === undefined ? [] : [`Wider transaction: ${wider}`]),
  ];
}

/* One entry over as many lines as it needs, broken between words. */
export function wrapEntry(entry: string, width: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of entry.split(" ")) {
    const next = current === "" ? word : `${current} ${word}`;
    if (next.length > width && current !== "") {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  return current === "" ? lines : [...lines, current];
}

/* The four lines, or undefined when the entries need more room (an attached statement). */
export function supplementalLines(entries: string[]): string[] | undefined {
  const lines = entries.flatMap((entry) => wrapEntry(entry, SUPPLEMENTAL_LINE_CHARACTERS));
  return lines.length > SUPPLEMENTAL_LINE_COUNT ? undefined : lines;
}
