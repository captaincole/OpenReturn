/*
 * K-1 items that stay the owner's own in adjusted taxable income, for a
 * taxpayer subject to the limit. Line 22 takes only the pass-throughs' excess
 * taxable income (ati.ts), which is right for a partner's or shareholder's
 * share of the entity's items (usc-26-2025::sec::s163::j-4-A), but three items
 * enter ATI apart from it, each with an amount from the entity's statement that
 * the holding's section163j answers give (facts/kinds/k1Section163j.ts):
 * - a partner's section 743(b) items: "the partner (not the partnership) takes
 *   into account such items. These adjustments are entered on line 13 (or line
 *   20)" (irs-8990-inst-2025::sec::line-6::b02; cfr-26-2025::sec::s1.163(j)-6::e-2).
 *   The part that is depreciation, amortization or depletion changes no 2025
 *   ATI, since ATI adds that back (who-must-file::b18); the rest of a positive
 *   adjustment is a line 13 addition (8990-F21);
 * - the gain on a partnership interest disposed of this year: the part in ATI
 *   (cfr-26-2025::sec::s1.163(j)-6::e-3, ::s1.163(j)-1::b-1-iv-E-3), stated (8990-F5);
 * - a beneficiary's business income from a trust or an estate, less the income
 *   the trust needed to deduct its own business interest
 *   (cfr-26-2025::sec::s1.163(j)-2::f), a line 20 reduction (8990-F27).
 * The cases the answers cannot settle stay named gaps.
 */

import { isPartnershipK1Form } from "../../facts/kinds/scheduleK1.js";
import { roundDollars, sum } from "../../money.js";
import { isPortfolio, roleOf, type ItemType } from "../passThrough/itemTypes.js";
import { entityTitle, type PassThroughEntity } from "../passThrough/items.js";

/*
 * What the owner's own K-1 items add to line 22, and to lines 13 and 20 that
 * print them; or the holding answers they wait for; or why they cannot be figured.
 */
export type OwnerItems =
  | { kind: "known"; ati: number; line13: number; line20: number }
  | { kind: "waits"; factKeys: string[] }
  | { kind: "gap"; reason: string };

/* Box 11 code F and box 13 code V of a partnership K-1 (passThrough/partnershipBoxes.ts). */
const SECTION_743B = ["section_743b_positive", "section_743b_negative"];

const businessItem = (entity: PassThroughEntity) =>
  entity.items.some(
    (item) => ["income", "deduction"].includes(roleOf(item.type)) && !isPortfolio(item.type),
  );

const gap = (entity: PassThroughEntity, why: string): OwnerItems => ({
  kind: "gap",
  reason: `${entityTitle(entity)}: ${why}`,
});

const waits = (entity: PassThroughEntity): OwnerItems => ({
  kind: "waits",
  factKeys: [entity.holdingKey],
});

/* The K-1 amounts of the items with this detail, positive; undefined when one is printed STMT. */
function amountsWithDetail(entity: PassThroughEntity, detail: string): number | undefined {
  const items = entity.items.filter((item) => item.detail === detail);
  if (items.some((item) => item.amount === undefined)) return undefined;
  return roundDollars(sum(...items.map((item) => Math.abs(item.amount ?? 0))));
}

/* 8990-F21: the section 743(b) adjustments, less the depreciation in them. */
function section743bItems(entity: PassThroughEntity): OwnerItems {
  const positive = amountsWithDetail(entity, "section_743b_positive");
  const negative = amountsWithDetail(entity, "section_743b_negative");
  if (positive === undefined || negative === undefined)
    return gap(entity, "a section 743(b) adjustment is printed STMT, so its amount is not known.");
  const answers = entity.holding?.section163j;
  const positiveDepreciation = positive > 0 ? answers?.section743bPositiveDepreciation : 0;
  const negativeDepreciation = negative > 0 ? answers?.section743bNegativeDepreciation : 0;
  if (positiveDepreciation === undefined || negativeDepreciation === undefined)
    return waits(entity);
  if (positiveDepreciation > positive || negativeDepreciation > negative)
    return gap(
      entity,
      "the depreciation stated for a section 743(b) adjustment is more than the K-1's amount.",
    );
  if (negative > negativeDepreciation)
    return gap(
      entity,
      `$${negative - negativeDepreciation} of the section 743(b) negative adjustments is not depreciation: it lowers ATI (line 20) only as far as the basis, at-risk and passive limits let it into tentative taxable income (irs-8990-inst-2025::sec::line-6::b01), which line 22 does not model for a K-1 item.`,
    );
  const addition = positive - positiveDepreciation;
  return { kind: "known", ati: addition, line13: addition, line20: 0 };
}

/* 8990-F5: the stated part of the gain on the interest disposed of. */
function dispositionGain(entity: PassThroughEntity): OwnerItems {
  const inAti = entity.holding?.section163j?.dispositionGainInAti;
  if (inAti === undefined) return waits(entity);
  if (inAti < 0)
    return gap(
      entity,
      "the interest was disposed of at a loss; the part of it in ATI counts only as far as tentative taxable income deducts it after the capital loss limit, which line 22 does not model.",
    );
  return { kind: "known", ati: roundDollars(inAti), line13: 0, line20: 0 };
}

const TRUST_RENTALS: ReadonlyArray<ItemType> = [
  "net_rental_real_estate_income",
  "other_net_rental_income",
];

/*
 * 8990-F27: a trust's or an estate's business income, less the income it
 * needed for its own interest.
 *
 * DECISION (2026-12-11, by the author, 8990-1): the beneficiary's business
 * income from a trust stays in line 22. Text A, line 19: "Enter the amount of
 * any income or gain items from pass-through entities"
 * (irs-8990-inst-2025::sec::line-19::b01), and other regulations count a trust
 * as a pass-through entity (cfr-26-2025::sec::s1.6011-9::c-3). Text B: "The
 * ATI of a beneficiary ... is reduced by any income ... received from the
 * trust or estate by the beneficiary to the extent such income was necessary
 * to permit a deduction ... for any business interest expense of the trust or
 * estate" (cfr-26-2025::sec::s1.163(j)-2::f; line-13::b01, ::b02). The engine
 * follows Text B: a reduction of ATI by trust income means the income was in
 * ATI, and section 163(j)(4) takes out only a partner's and an S corporation
 * shareholder's share.
 */
function trustIncome(entity: PassThroughEntity): OwnerItems {
  const rental = entity.items.some(
    (item) => TRUST_RENTALS.includes(item.type) && (item.amount ?? 0) !== 0,
  );
  if (rental)
    return gap(
      entity,
      "a beneficiary's rental income from a trust or an estate is in ATI only if the rental is a trade or business, which the answers do not say.",
    );
  const business = entity.items.filter((item) => item.type === "ordinary_business_income");
  if (business.some((item) => item.amount === undefined))
    return gap(entity, "the ordinary business income is printed STMT, so its amount is not known.");
  const income = roundDollars(sum(...business.map((item) => item.amount)));
  if (income < 0)
    return gap(entity, "a business loss from a trust or an estate is not modeled in line 22.");
  const reduction = entity.holding?.section163j?.trustIncomeForInterest;
  if (reduction === undefined) return waits(entity);
  const line20 = roundDollars(reduction);
  return { kind: "known", ati: income - line20, line13: 0, line20 };
}

/* Each part of one K-1, in the order the reasons name them. */
function partsOf(entity: PassThroughEntity): OwnerItems[] {
  const parts: OwnerItems[] = [];
  if (isPartnershipK1Form(entity.form)) {
    const adjusted = entity.items.some((item) => SECTION_743B.includes(item.detail ?? ""));
    if (adjusted) parts.push(section743bItems(entity));
    if (entity.holding?.disposedOfEntirely === true && businessItem(entity))
      parts.push(dispositionGain(entity));
  }
  if (entity.form === "1041" && businessItem(entity)) parts.push(trustIncome(entity));
  return parts;
}

/* The owner's own K-1 items of every K-1 on the return: the first gap, else the answers they wait for, else their sum. */
export function ownerItemsOf(entities: readonly PassThroughEntity[]): OwnerItems {
  const parts = entities.flatMap(partsOf);
  const stopped = parts.find((part) => part.kind === "gap");
  if (stopped) return stopped;
  const factKeys = parts.flatMap((part) => (part.kind === "waits" ? part.factKeys : []));
  if (factKeys.length > 0) return { kind: "waits", factKeys: [...new Set(factKeys)] };
  const known = parts.flatMap((part) => (part.kind === "known" ? [part] : []));
  return {
    kind: "known",
    ati: sum(...known.map((part) => part.ati)),
    line13: sum(...known.map((part) => part.line13)),
    line20: sum(...known.map((part) => part.line20)),
  };
}
