/*
 * The Section B answers a form still waits for, as the fact keys of the gifts
 * that must be recorded again with them. "If a box is provided for entry of a
 * number, Form 8283 will not be considered complete unless a number is entered"
 * (irs-8283-inst-2025::sec::how-to-complete::b01); an entry left blank is
 * "nonresponsive" (::failure-to-file-form-8283::b01).
 */

import type { SectionBPage } from "./copies.js";
import { isTangiblePersonalProperty } from "./deduction.js";
import type { Form8283Row } from "./rows.js";
import {
  completesPartFive,
  isMember,
  isPhysicalProperty,
  pageAcknowledgment,
  pageAppraiser,
  physicalConditionColumn,
  relevantBasisRequired,
  sectionBDateAcquired,
} from "./sectionB.js";

/*
 * A row's own answers: columns (b) and (d)–(f) (line-3::b01–b02), the total
 * appraised FMV of a member (::b02), the relevant basis column (h) needs
 * (::b04), and the Part II answers of a partial interest or a restriction
 * (part-ii-partial-interests-and-restricted-use::b01). A gift marked only
 * `partialInterestOrRestrictedUse` waits until it says which.
 */
function rowWaits(row: Form8283Row): boolean {
  const gift = row.gift;
  const conservation = gift.propertyType === "conservation";
  const partTwoUnknown =
    gift.partialInterestOrRestrictedUse === true &&
    !gift.partialInterest &&
    !gift.restrictions &&
    !conservation;
  const locationMissing =
    gift.partialInterest !== undefined &&
    isTangiblePersonalProperty(gift) &&
    !gift.partialInterest.propertyLocation?.trim();
  const answers = [
    row.deduction === undefined,
    isPhysicalProperty(gift) && physicalConditionColumn(row) === undefined,
    sectionBDateAcquired(row) === undefined,
    !gift.howAcquired?.trim(),
    gift.costBasis === undefined,
    isMember(gift) && gift.passThrough?.totalAppraisedValue === undefined,
    relevantBasisRequired(gift) && gift.passThrough?.relevantBasis === undefined,
    partTwoUnknown,
    locationMissing,
  ];
  return answers.some((waits) => waits);
}

/*
 * The page's own answers: Part IV's appraiser (part-iv-declaration-of-appraiser::b02:
 * "the appraiser must complete Part IV"), and Part V's acknowledgment and its
 * unrelated use question (part-v-donee-acknowledgment::b01), which a member's form leaves blank.
 */
function pageWaits(page: SectionBPage): string[] {
  const first = page.rows[0].factKey;
  const keys: string[] = [];
  if (pageAppraiser(page) === undefined) keys.push(first);
  if (completesPartFive(page)) {
    if (pageAcknowledgment(page) === undefined) keys.push(first);
    for (const row of page.rows) {
      if (row.gift.unrelatedUse === undefined) keys.push(row.factKey);
    }
  }
  return keys;
}

/* The fact keys of the gifts on a Section B page that wait for an answer. */
export function sectionBMissing(page: SectionBPage): string[] {
  const rowKeys = page.rows.filter(rowWaits).map((row) => row.factKey);
  return [...new Set([...rowKeys, ...pageWaits(page)])];
}
