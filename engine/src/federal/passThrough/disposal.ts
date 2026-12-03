/*
 * A disposal of S corporation stock this year, for Form 7203: the stock basis
 * "at the date of sale" of a part sold, and what happens to the losses held
 * back when all of the stock is gone.
 *
 * - Part of the stock: "If a portion of your stock is redeemed, sold, or
 *   otherwise disposed of during the year, attach two separate forms. Use the
 *   first to figure your stock basis at the date of sale and the second to
 *   figure your stock and debt basis at year end"; line 13 "includes the
 *   reduction to basis for the sale or redemption of part of your stock"
 *   (irs-7203-inst-2025::sec::line-13::b01). The adjustments for the shares
 *   disposed of "are effective immediately prior to the disposition"
 *   (cfr-26-2025::sec::s1.1367-1::d-1), and each share takes its part of the
 *   year's items per share, per day (cfr-26-2025::sec::s1.1377-1::a-1), the
 *   day of the disposal included (::a-2-ii).
 * - All of the stock: "any disallowed loss or deduction is permanently
 *   disallowed" (cfr-26-2025::sec::s1.1366-2::a-6-i, which the instructions
 *   cite for column (e), irs-7203-inst-2025::sec::part-iii::b03), except a
 *   transfer to a spouse or incident to divorce, whose losses carry to the
 *   transferee (usc-26-2025::sec::s1366::d-2, ::a-6-ii).
 */

import type { K1PartialDisposal, StockBasisAdjustments } from "../../facts/index.js";
import type { PassThroughEntity, PassThroughItem } from "./items.js";

/*
 * A shareholder who disposed of stock checks column (e) and attaches the basis
 * computation (irs-1040se-inst-2025::sec::line-28::b03). Fewer shares at the
 * end of the year than at the start (Part II item H) is such a disposal.
 */
export function soldSomeShares(entity: PassThroughEntity): boolean {
  const k1 = entity.k1;
  if (k1.form !== "1120-S") return false;
  const { sharesAtStart, sharesAtEnd } = k1;
  return sharesAtStart !== undefined && sharesAtEnd !== undefined && sharesAtEnd < sharesAtStart;
}

/* The shares disposed of: item H's shares at the start less those at the end. */
export function sharesDisposed(entity: PassThroughEntity): number {
  const k1 = entity.k1;
  if (k1.form !== "1120-S") return 0;
  return (k1.sharesAtStart ?? 0) - (k1.sharesAtEnd ?? 0);
}

/* All of the stock is gone: the holding says so, or item H shows no shares at the end. */
export function disposedOfAllStock(entity: PassThroughEntity): boolean {
  if (entity.k1.form !== "1120-S") return false;
  if (entity.holding?.disposedOfEntirely === true) return true;
  return soldSomeShares(entity) && entity.k1.sharesAtEnd === 0;
}

/* Part of the stock is gone and part is still held. */
export const disposedOfPart = (entity: PassThroughEntity) =>
  soldSomeShares(entity) && !disposedOfAllStock(entity);

/*
 * The holding lacks a disposal answer: the disposal of part of the stock, or,
 * on a final K-1, whether the stock is gone. A final K-1 with the stock still
 * held (the corporation's S election ended) is not a disposal: its losses
 * carry to the post-termination transition period (usc-26-2025::sec::s1366::d-3-A).
 */
export function disposalAnswersMissing(entity: PassThroughEntity): boolean {
  if (entity.k1.form !== "1120-S") return false;
  const finalUnexplained =
    entity.k1.finalK1 === true &&
    entity.holding?.disposedOfEntirely === undefined &&
    !disposedOfAllStock(entity);
  const partUnstated = disposedOfPart(entity) && entity.holding?.partialDisposal === undefined;
  return finalUnexplained || partUnstated;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/* The day of the year of a YYYY-MM-DD date (January 1 is day 1), and the days in its year. */
function dayOfYear(date: string): { day: number; days: number } {
  const [year, month, day] = date.split("-").map(Number);
  const first = Date.UTC(year, 0, 1);
  return {
    day: (Date.UTC(year, month - 1, day) - first) / DAY_MS + 1,
    days: (Date.UTC(year + 1, 0, 1) - first) / DAY_MS,
  };
}

/*
 * The part of the K-1's items that the shares disposed of take: their share
 * days over the shareholder's (cfr-26-2025::sec::s1.1377-1::a-1). The
 * shareholder held item H's shares at the start through the day of the
 * disposal, and the shares at the end after it (one disposal, no shares
 * bought; federal/7203/QUESTIONS.md item 17).
 */
export function disposedShare(entity: PassThroughEntity, disposal: K1PartialDisposal): number {
  const k1 = entity.k1;
  if (k1.form !== "1120-S") return 0;
  const start = k1.sharesAtStart ?? 0;
  const end = k1.sharesAtEnd ?? 0;
  const { day, days } = dayOfYear(disposal.date);
  const held = Math.min(day, days);
  const total = start * held + end * (days - held);
  return total > 0 ? (sharesDisposed(entity) * held) / total : 0;
}

const scaledAdjustments = (adjustments: StockBasisAdjustments | undefined, share: number) =>
  adjustments &&
  (Object.fromEntries(
    Object.entries(adjustments).map(([field, amount]) => [field, (amount ?? 0) * share]),
  ) as StockBasisAdjustments);

/*
 * The shares disposed of, as the first Form 7203 sees them: their basis at the
 * start, their part of each item and of the owner's stated adjustments, and
 * the distributions paid on them. Loans, contributions, losses carried from
 * earlier years and last year's nondeductible expenses stay with the
 * shareholder on the year-end form (QUESTIONS.md item 17).
 */
export function disposedSharesOf(
  entity: PassThroughEntity,
  disposal: K1PartialDisposal,
): PassThroughEntity {
  const share = disposedShare(entity, disposal);
  const scaled = (item: PassThroughItem): PassThroughItem =>
    item.amount === undefined ? item : { ...item, amount: item.amount * share };
  const items = entity.items
    .filter((item) => item.type !== "distribution" && item.type !== "loan_repayment")
    .map(scaled);
  const distribution: PassThroughItem = {
    entityKey: entity.key,
    type: "distribution",
    amount: disposal.distributions,
    box: "16",
    code: "D",
    label: "Distributions on the shares disposed of",
  };
  return {
    ...entity,
    holding: { stockBasisAtStart: disposal.basisAtStart },
    stockBasis: {
      section1367Election: entity.stockBasis?.section1367Election,
      adjustments: scaledAdjustments(entity.stockBasis?.adjustments, share),
    },
    items: disposal.distributions > 0 ? [...items, distribution] : items,
    priorYearItems: [],
  };
}
