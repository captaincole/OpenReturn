/*
 * K-1 items that line 22 needs and the K-1 facts do not give, for a taxpayer
 * subject to the limit. Line 22 takes only the pass-throughs' excess taxable
 * income (ati.ts), which is right for a partner's or shareholder's share of
 * the entity's items (usc-26-2025::sec::s163::j-4-A), but three items stay
 * the owner's own and enter ATI in a way the engine cannot figure:
 * - a partner's section 743(b) items: "the partner (not the partnership) takes
 *   into account such items. These adjustments are entered on line 13 (or line
 *   20)" (irs-8990-inst-2025::sec::line-6::b02); whether each is depreciation,
 *   which ATI adds back for 2025, is on the partnership's statement (8990-F21);
 * - the gain or loss on a partnership interest disposed of this year: in ATI
 *   when the partnership owns only non-excepted trade or business assets, by
 *   the allocation of 26 CFR 1.163(j)-10(c) otherwise, less the partner's share
 *   of the 2018 to 2021 depreciation (cfr-26-2025::sec::s1.163(j)-6::e-3,
 *   ::s1.163(j)-1::b-1-iv-E-3); the K-1 facts hold neither (8990-F5);
 * - a beneficiary's business income from a trust or an estate: a trust is not
 *   a pass-through under section 163(j)(4), and the beneficiary's ATI is
 *   reduced by the income the trust needed to deduct its own interest
 *   (cfr-26-2025::sec::s1.163(j)-2::f), which no K-1 box prints (8990-F27).
 * Each is a named gap on line 22, not an amount left out.
 */

import { isPartnershipK1Form } from "../../facts/kinds/scheduleK1.js";
import { isPortfolio, roleOf } from "../passThrough/itemTypes.js";
import { entityTitle, type PassThroughEntity } from "../passThrough/items.js";

const SECTION_743B = ["section_743b_positive", "section_743b_negative"];

const businessItem = (entity: PassThroughEntity) =>
  entity.items.some(
    (item) => ["income", "deduction"].includes(roleOf(item.type)) && !isPortfolio(item.type),
  );

/* Why line 22 cannot be summed from these K-1s, or undefined. */
export function ownerItemsGap(entities: readonly PassThroughEntity[]): string | undefined {
  const adjusted = entities.find(
    (entity) =>
      isPartnershipK1Form(entity.form) &&
      entity.items.some((item) => SECTION_743B.includes(item.detail ?? "")),
  );
  if (adjusted)
    return `${entityTitle(adjusted)}: the partner's section 743(b) items enter ATI on line 13 or line 20 (irs-8990-inst-2025::sec::line-6::b02), and whether each is depreciation is on the partnership's statement, which the K-1 fact does not hold.`;
  const disposed = entities.find(
    (entity) =>
      isPartnershipK1Form(entity.form) &&
      entity.holding?.disposedOfEntirely === true &&
      businessItem(entity),
  );
  if (disposed)
    return `${entityTitle(disposed)}: the interest was disposed of this year; its gain or loss is in ATI as far as the partnership owns non-excepted trade or business assets, less the partner's share of its 2018 to 2021 depreciation (26 CFR 1.163(j)-6(e)(3), 1.163(j)-1(b)(1)(iv)(E)(3)), which the engine does not hold.`;
  const trust = entities.find((entity) => entity.form === "1041" && businessItem(entity));
  if (trust)
    return `${entityTitle(trust)}: a beneficiary's business income from a trust or an estate enters ATI less the income the trust needed to deduct its own business interest (26 CFR 1.163(j)-2(f)), which no K-1 box prints.`;
  return undefined;
}
