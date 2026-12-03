/*
 * Which section of Form 8283 lists each noncash gift, and the facts of each
 * row: the deduction, the group of similar items and the holding period.
 * Pure functions; lines.ts and copies.ts read them.
 */

import type {
  NoncashGiftFact,
  NoncashGiftFactValue,
  NoncashPropertyType,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  giftDeduction,
  heldMoreThanOneYear,
  NO_TERMS,
  SMALL_GIFT_LIMIT,
  testedAmount,
  type GiftTerms,
} from "./deduction.js";
import { toFiftyPercentOrganization } from "./reductions.js";

/* Section A: $5,000 or less per item or group (irs-8283-inst-2025::sec::which-sections-to-complete::b01). */
export const SECTION_A_LIMIT = 5000;

export interface Form8283Row {
  factKey: string;
  gift: NoncashGiftFactValue;
  /* Column (h) of Section A, column (i) of Section B: before rounding; undefined while an input it needs is missing. */
  deduction: number | undefined;
  /* The deduction of the gift's group of similar items (its own when alone), for the $500, $5,000 and $20,000 tests. */
  groupDeduction: number;
  heldMoreThanOneYear: boolean | undefined;
  /* The section 170(b)(1)(C)(iii) election limits this gift to its basis, so column (g) prints (line-1::b04). */
  basisElection: boolean;
}

export const groupKeyOf = (fact: { factKey: string; gift: NoncashGiftFactValue }): string =>
  fact.gift.similarItemsGroup ?? fact.factKey;

function groupTotals(facts: NoncashGiftFact[], terms: GiftTerms): Map<string, number> {
  const totals = new Map<string, number>();
  for (const fact of facts) {
    const amount = testedAmount(fact.gift, terms);
    totals.set(groupKeyOf(fact), sum(totals.get(groupKeyOf(fact)), amount));
  }
  return totals;
}

/* A partial interest or a condition on the donee's use (which-sections-to-complete::b06), by the flag or by its Part II answers. */
export const isPartialOrRestricted = (gift: NoncashGiftFactValue): boolean =>
  gift.partialInterestOrRestrictedUse === true ||
  gift.partialInterest !== undefined ||
  gift.restrictions !== undefined;

const ALWAYS_SECTION_A: ReadonlySet<NoncashPropertyType> = new Set([
  "publicly_traded_security",
  "intellectual_property",
  "inventory",
]);

/*
 * which-sections-to-complete::b04–b05: Section A takes these even over $5,000:
 * publicly traded securities, intellectual property, inventory, and a vehicle
 * whose deduction is limited to the gross proceeds, with its acknowledgment.
 * A partial interest or restricted use over $5,000 goes to Section B (::b06).
 */
function sectionAAtAnyAmount(gift: NoncashGiftFactValue): boolean {
  if (isPartialOrRestricted(gift)) return false;
  if (ALWAYS_SECTION_A.has(gift.propertyType)) return true;
  const vehicle = gift.vehicle;
  return (
    gift.propertyType === "vehicle" &&
    vehicle !== undefined &&
    vehicle.acknowledgmentAttached &&
    !vehicle.fmvException
  );
}

/*
 * Section B: an item or group over $5,000 that Section A does not take
 * (which-sections-to-complete::b05; a group counts every donee, ::b01), and a
 * single article of clothing or household item below good used condition
 * deducted at over $500 (::b05). A member of a pass-through entity completes
 * the section the entity completed (::b01: "Members in a pass-through entity
 * completing their own Form 8283 should complete the same section").
 */
export function needsSectionB(
  gift: NoncashGiftFactValue,
  groupDeduction: number,
  terms: GiftTerms = NO_TERMS,
): boolean {
  if (gift.passThrough) return gift.passThrough.entitySection === "B";
  const belowGoodUsed =
    gift.propertyType === "clothing_household" &&
    gift.goodUsedCondition === false &&
    testedAmount(gift, terms) > SMALL_GIFT_LIMIT;
  return belowGoodUsed || (groupDeduction > SECTION_A_LIMIT && !sectionAAtAnyAmount(gift));
}

export interface SortedRows {
  sectionA: Form8283Row[];
  sectionB: Form8283Row[];
}

/* Each gift's row, in the order the gifts were recorded, sorted into the two sections. */
export function sortRows(facts: NoncashGiftFact[], terms: GiftTerms = NO_TERMS): SortedRows {
  const groups = groupTotals(facts, terms);
  const sorted: SortedRows = { sectionA: [], sectionB: [] };
  for (const fact of facts) {
    const groupDeduction = groups.get(groupKeyOf(fact)) ?? 0;
    const row: Form8283Row = {
      factKey: fact.factKey,
      gift: fact.gift,
      deduction: giftDeduction(fact.gift, terms),
      groupDeduction,
      heldMoreThanOneYear: heldMoreThanOneYear(fact.gift),
      basisElection:
        terms.fiftyPercentElection === true &&
        toFiftyPercentOrganization(fact.gift, terms) === true,
    };
    const section = needsSectionB(fact.gift, groupDeduction, terms);
    (section ? sorted.sectionB : sorted.sectionA).push(row);
  }
  return sorted;
}
