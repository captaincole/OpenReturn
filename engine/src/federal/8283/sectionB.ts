/*
 * Form 8283 Section B (irs-8283-inst-2025::sec::section-b::b01): one item, or
 * up to three items of one group to one donee, on each form (copies.ts).
 * Part I describes the property, Part II a partial interest or a restriction,
 * Part III the items appraised at $500 or less, Part IV the appraiser and
 * Part V the donee. Pure functions over one form's page; the bindings read them.
 */

import type {
  NoncashGiftAppraiser,
  NoncashGiftDonee,
  NoncashGiftFactValue,
  NoncashPropertyType,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import type { SectionBPage } from "./copies.js";
import { monthAndYear } from "./lines.js";
import type { Form8283Row } from "./rows.js";

/* Line 3 rows A–C. */
export const SECTION_B_LETTERS = ["A", "B", "C"] as const;
/* Part III: "an appraised value of not more than $500 (per item)" (part-iii-taxpayer-donor-statement::b01). */
export const PART_III_LIMIT = 500;

/* Property that is neither tangible personal property nor real property: column (b) is blank for it (line-3::b01). */
const NOT_PHYSICAL: ReadonlySet<NoncashPropertyType> = new Set([
  "publicly_traded_security",
  "other_security",
  "digital_asset",
  "intellectual_property",
]);

export const isPhysicalProperty = (gift: NoncashGiftFactValue): boolean =>
  !NOT_PHYSICAL.has(gift.propertyType);

export const isMember = (gift: NoncashGiftFactValue): boolean => gift.passThrough !== undefined;

const isConservation = (gift: NoncashGiftFactValue): boolean =>
  gift.propertyType === "conservation";

const trimmed = (text: string | undefined): string | undefined => text?.trim() || undefined;

/* Line 2b(1): the NPS number of a qualified conservation contribution of a certified historic structure (deduction-for-donation-of-inventory::b11–b12). */
export function historicStructureNumber(page: SectionBPage): string | undefined {
  if (page.box !== "2b") return undefined;
  const numbers = page.rows.map((row) => trimmed(row.gift.certifiedHistoricStructureNpsNumber));
  return numbers.find((number) => number !== undefined);
}

/* Column (b): "If any tangible personal property or real property was donated" (line-3::b01). */
export const physicalConditionColumn = (row: Form8283Row): string | undefined =>
  isPhysicalProperty(row.gift) ? trimmed(row.gift.physicalCondition) : undefined;

/*
 * Column (c): the FMV from the appraisal, the taxpayer's share of property
 * owned jointly (line-3::b01); a member of a pass-through entity enters the
 * total appraised FMV (::b02).
 */
export function appraisedValueColumn(row: Form8283Row): number | undefined {
  const passThrough = row.gift.passThrough;
  if (passThrough) return roundDollars(passThrough.totalAppraisedValue);
  return roundDollars(row.gift.fairMarketValue);
}

/* Column (d): the date acquired, month and year, or "Various" (line-3::b02). */
export const sectionBDateAcquired = (row: Form8283Row): string | undefined =>
  monthAndYear(row.gift.dateAcquired);

/* Column (g): "Enter the amount received for bargain sales" (line-3::b03); blank for a gift with no sale. */
export function bargainSaleColumn(row: Form8283Row): number | undefined {
  const received = row.gift.bargainSaleAmountReceived ?? 0;
  return received > 0 ? roundDollars(received) : undefined;
}

/*
 * Column (h): only for a qualified conservation contribution of a
 * pass-through entity, where "An ultimate member should report its own
 * relevant basis" (line-3::b03–b04). Blank for every other gift.
 */
export function relevantBasisColumn(row: Form8283Row): number | undefined {
  if (!isMember(row.gift) || !isConservation(row.gift)) return undefined;
  return roundDollars(row.gift.passThrough?.relevantBasis);
}

/*
 * Column (h) is required unless the three-year holding period or the family
 * pass-through entity exception applies, and then still for a certified
 * historic structure (line-3::b04).
 */
export function relevantBasisRequired(gift: NoncashGiftFactValue): boolean {
  const passThrough = gift.passThrough;
  if (!passThrough || !isConservation(gift)) return false;
  const historic = trimmed(gift.certifiedHistoricStructureNpsNumber) !== undefined;
  const excepted =
    passThrough.familyPassThroughEntity || passThrough.threeYearHoldingPeriodException === true;
  return historic || !excepted;
}

/* Column (i): only "if you are a pass-through entity or a member" (line-3::b04): the member's share. */
export const deductionClaimedColumn = (row: Form8283Row): number | undefined =>
  isMember(row.gift) ? roundDollars(row.deduction) : undefined;

/* The one row a part of Part II describes, or "many" when the part applies to more than one property. */
export type PartTwoRow = { row: Form8283Row; letter: string } | "many" | undefined;

function onePartTwoRow(
  page: SectionBPage,
  applies: (gift: NoncashGiftFactValue) => boolean,
): PartTwoRow {
  const matches = page.rows
    .map((row, index) => ({ row, letter: SECTION_B_LETTERS[index] }))
    .filter(({ row }) => applies(row.gift) && !isConservation(row.gift));
  if (matches.length > 1) return "many";
  return matches[0];
}

/*
 * Lines 4a–4e: "Complete lines 4a–4e only if you contributed less than the
 * entire interest in property listed in Section B, Part I" (part-ii-partial-interests-and-restricted-use::b01).
 * Part II is for property other than a qualified conservation contribution.
 */
export const partialInterestRow = (page: SectionBPage): PartTwoRow =>
  onePartTwoRow(page, (gift) => gift.partialInterest !== undefined);

/* Lines 5a–5c: "only if you attached restrictions to the right to the income, use, or disposition" (::b01). */
export const restrictionsRow = (page: SectionBPage): PartTwoRow =>
  onePartTwoRow(page, (gift) => gift.restrictions !== undefined);

/* Line 4c: the prior year's donee, its street, and its city, state and ZIP code. */
export const doneeCityStateZip = (donee: NoncashGiftDonee): string =>
  `${donee.city}, ${donee.state} ${donee.zip}`;

/* Line 4e prints on a short line and a full line under it. */
export const POSSESSION_FIRST_LINE = 24;

/* The words that fit on the first line, and the rest. */
export function splitAtWord(text: string, firstLine: number): [string, string | undefined] {
  const words = text
    .trim()
    .split(" ")
    .filter((word) => word.length > 0);
  let first = "";
  let index = 0;
  for (; index < words.length; index++) {
    const next = first === "" ? words[index] : `${first} ${words[index]}`;
    if (next.length > firstLine && first !== "") break;
    first = next;
  }
  const rest = words.slice(index).join(" ");
  return [first, rest === "" ? undefined : rest];
}

/*
 * Part III: each item of Part I that "the appraisal identifies as having a
 * value of $500 or less"; "If you show a single item as 'Property A' in Part I
 * and that item is appraised at $500 or less, then the entry 'Property A' in
 * Part III is enough" (part-iii-taxpayer-donor-statement::b01–b02). Each row is one item.
 */
export function partThreeItems(page: SectionBPage): string | undefined {
  const letters = page.rows
    .map((row, index) => ({ value: appraisedValueColumn(row), letter: SECTION_B_LETTERS[index] }))
    .filter(({ value }) => value !== undefined && value <= PART_III_LIMIT)
    .map(({ letter }) => `Property ${letter}`);
  return letters.length > 0 ? letters.join(", ") : undefined;
}

/* Part IV: the page's appraiser; "many" when its rows name different appraisers. */
export function pageAppraiser(page: SectionBPage): NoncashGiftAppraiser | "many" | undefined {
  const named = page.rows.flatMap((row) => (row.gift.appraiser ? [row.gift.appraiser] : []));
  const distinct = new Set(named.map((appraiser) => JSON.stringify(appraiser)));
  if (distinct.size > 1) return "many";
  return named[0];
}

/* The appraiser's or the donee's city, state and ZIP code on one line. */
export const cityStateZip = (place: { city: string; state: string; zip: string }): string =>
  `${place.city}, ${place.state} ${place.zip}`;

/*
 * Part V is the donee's. "The donee organization is not required to complete
 * Part V for each member's Form 8283" (part-v-donee-acknowledgment::b02): a
 * member's form leaves it blank.
 */
export const completesPartFive = (page: SectionBPage): boolean => !isMember(page.rows[0].gift);

export const pageAcknowledgment = (page: SectionBPage) =>
  page.rows.find((row) => row.gift.doneeAcknowledgment)?.gift.doneeAcknowledgment;

/* Part V's question: yes when the donee puts any item to an unrelated use; undefined while one is not stated. */
export function unrelatedUseAnswer(page: SectionBPage): boolean | undefined {
  const answers = page.rows.map((row) => row.gift.unrelatedUse);
  if (answers.some((answer) => answer === true)) return true;
  if (answers.some((answer) => answer === undefined)) return undefined;
  return false;
}
