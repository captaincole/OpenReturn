/*
 * Schedule H (Form 8865) arithmetic and the text rules of its columns. Pure
 * functions of one event; copy.ts lays the rows out. Every amount is in U.S.
 * dollars and rounds to whole dollars at the end (money.ts).
 */

import type {
  AccelerationEvent,
  PartialInterestDisposition,
  Section367Transfer,
  SuccessorParagraph,
  TerminationParagraph,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

/* Each Part I to V prints three rows; the rest go in Part VI (schedule-h-form-8865-acceleration::b01). */
export const ROWS_PER_PART = 3;
/* Part VI prints three rows. */
export const SUPPLEMENTAL_ROWS = 3;
const PERCENT = 100;

/*
 * Part I column (d): "the amount of the gain recognized by the U.S. transferor
 * for the section 721(c) property resulting from the acceleration event"
 * (irs-8865-inst-2025::sec::part-i-3::b03).
 * - Full or deemed: "gain in an amount equal to the remaining built-in gain that
 *   would have been allocated to the U.S. transferor if the section 721(c)
 *   partnership had sold the section 721(c) property immediately before the
 *   acceleration event for fair market value" (cfr-26-2025::sec::s1.721(c)-4::c-1, ::b-4).
 * - Regulatory allocation: "an amount of gain (but not in excess of remaining
 *   built-in gain) equal to the amount of the allocation" (cfr-26-2025::sec::s1.721(c)-5::d-2).
 * - Section 734 distribution: "an amount of gain (but not in excess of the
 *   remaining built-in gain) equal to the positive basis adjustment ... under
 *   section 734, reduced (but not below zero) by the amount of gain recognized
 *   by the U.S. transferor ... under section 731(a)" (cfr-26-2025::sec::s1.721(c)-5::d-3).
 */
export function accelerationGain(event: AccelerationEvent): number {
  const remaining = atLeast(0, event.remainingBuiltInGain);
  if (event.kind === "partial_regulatory_allocation") {
    const allocation = atLeast(0, event.regulatoryAllocation);
    return roundDollars(allocation < remaining ? allocation : remaining);
  }
  if (event.kind === "partial_section_734") {
    const adjustment = atLeast(0, (event.section734Adjustment ?? 0) - (event.section731Gain ?? 0));
    return roundDollars(adjustment < remaining ? adjustment : remaining);
  }
  return roundDollars(remaining);
}

/*
 * Part I column (e): "the amount that the section 721(c) partnership will
 * increase its basis in the section 721(c) property as a result of the
 * acceleration event" (part-i-3::b03). The partnership "will increase its basis
 * ... by the amount of built-in gain recognized" (cfr-26-2025::sec::s1.721(c)-4::c-2),
 * and a partial event follows that rule "to the extent that the U.S. transferor
 * is required to recognize gain" (cfr-26-2025::sec::s1.721(c)-5::d-1).
 *
 * DECISION (2026-11-29, by the author, 8865-schedule-h-1): for a section 734
 * distribution the column holds the positive section 734 adjustment. The
 * regulation says "the partnership will not increase its basis under
 * § 1.721(c)-4(c)(2) by the amount of gain recognized" (cfr-26-2025::sec::s1.721(c)-5::d-3),
 * while the column asks the basis increase "as a result of the acceleration
 * event", and the event is the distribution, whose section 734 adjustment is
 * that increase. The regulation bars a second increase; it does not make the
 * distribution's own increase zero.
 */
export function basisAdjustment(event: AccelerationEvent): number {
  if (event.kind === "partial_section_734") {
    return roundDollars(atLeast(0, event.section734Adjustment));
  }
  return accelerationGain(event);
}

/*
 * Part I column (f): "Check the box if there is a partial acceleration event
 * and the U.S. transferor recognizes a partial gain for the section 721(c)
 * property" (part-i-3::b03). Both conditions hold: a section 734 distribution
 * whose section 731(a) gain covers the adjustment is still a partial event
 * (cfr-26-2025::sec::s1.721(c)-5::d-3), but no gain is recognized, so the box
 * stays empty.
 */
export const isPartialAcceleration = (event: AccelerationEvent): boolean =>
  (event.kind === "partial_regulatory_allocation" || event.kind === "partial_section_734") &&
  accelerationGain(event) > 0;

/*
 * Part I column (b): "including the citation in the case of a partial or
 * deemed acceleration event" (part-i-3::b02).
 */
const ACCELERATION_CITATIONS: Record<AccelerationEvent["kind"], string | undefined> = {
  full: undefined,
  deemed: "Regs. sec. 1.721(c)-4(b)(4)",
  partial_regulatory_allocation: "Regs. sec. 1.721(c)-5(d)(2)",
  partial_section_734: "Regs. sec. 1.721(c)-5(d)(3)",
};

const withCitation = (description: string, citation: string | undefined): string =>
  citation === undefined ? description : `${description} (${citation})`;

export const accelerationDescription = (event: AccelerationEvent): string =>
  withCitation(event.description, ACCELERATION_CITATIONS[event.kind]);

/* Part II column (b): "including the citation to the relevant paragraph in Regulations section 1.721(c)-5(b)" (part-ii-2::b01). */
export const terminationDescription = (description: string, paragraph: TerminationParagraph) =>
  withCitation(description, `Regs. sec. 1.721(c)-5${paragraph}`);

/* Part III column (b): "including the citation to the relevant paragraph in Regulations section 1.721(c)-5(c)" (part-iii-2::b02). */
export const successorDescription = (description: string, paragraph: SuccessorParagraph) =>
  withCitation(description, `Regs. sec. 1.721(c)-5${paragraph}`);

/* Part IV column (a) "including whether the interest was a direct or indirect interest" (part-iv-2::b02). */
export const dispositionDescription = (row: PartialInterestDisposition): string =>
  `${row.description} (${row.indirect ? "indirect interest, through one or more partnerships" : "direct interest"})`;

/* Part V column (b) "including whether the transfer was a direct or indirect transfer" (part-v-2::b03). */
export const section367Description = (row: Section367Transfer): string =>
  `${row.description} (${row.indirect ? "indirect transfer, through one or more partnerships" : "direct transfer"})`;

/*
 * Part IV: the share of a property's remaining built-in gain that stays with
 * the interest retained. "If the contributing partner transfers a portion of
 * the partnership interest, the share of built-in gain or loss proportionate
 * to the interest transferred must be allocated to the transferee partner"
 * (cfr-26-2025::sec::s1.704-3::a-7), applied by 1.721(c)-5(f)
 * (cfr-26-2025::sec::s1.721(c)-5::f) and part-iv-2::b01.
 *
 * DECISION (2026-11-29, by the author, 8865-schedule-h-3): columns (c) and (d)
 * are both percentages of the section 721(c) partnership, so the interest
 * before the event is (c) + (d) and the share retained is (d) / ((c) + (d)).
 * Column (c) reads "the percentage of partnership interest that was disposed
 * of in the event" and column (d) "the percentage of the partnership interest
 * ... that the U.S. transferor retained immediately after the event"
 * (part-iv-2::b02); (c) could also be read as a share of the transferor's own
 * interest. One base for both columns is the reading under which (c) and (d)
 * describe the same interest.
 */
export function retainedShare(row: PartialInterestDisposition): number {
  const before = row.disposedPercent + row.retainedPercent;
  return before > 0 ? row.retainedPercent / before : 0;
}

/* One property's remaining built-in gain attributable to the interest retained, unrounded. */
export const retainedBuiltInGain = (
  row: PartialInterestDisposition,
  remainingBuiltInGain: number,
): number => atLeast(0, remainingBuiltInGain) * retainedShare(row);

/*
 * Part IV column (e): "the aggregate amount of the remaining built-in gain for
 * all of the section 721(c) properties that is attributable to the portion of
 * the interest ... that is retained" (part-iv-2::b02). The rows keep their
 * cents and the total rounds once.
 */
export const aggregateRetainedBuiltInGain = (row: PartialInterestDisposition): number =>
  roundDollars(
    sum(...row.properties.map((each) => retainedBuiltInGain(row, each.remainingBuiltInGain))),
  );

/*
 * Part V column (d): "the remaining portion of built-in gain recognized by the
 * U.S. transferor under section 721(c) ... if the section 721(c) partnership
 * had sold that portion of the section 721(c) property immediately before the
 * transfer for FMV. This amount should not include any gain or income
 * recognized ... pursuant to section 367" (part-v-2::b03). The portion is the
 * part of the property no U.S. person is treated as transferring under section
 * 367 (cfr-26-2025::sec::s1.721(c)-5::e; the 30% of CFC1 in
 * cfr-26-2025::sec::s1.721(c)-7::b-5-ii-B).
 */
export const section367Gain = (row: Section367Transfer): number =>
  roundDollars((atLeast(0, row.remainingBuiltInGain) * row.portionOutside367Percent) / PERCENT);

/* A YYYY-MM-DD date as the form prints it, MM/DD/YYYY. */
export function printedDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}

/* Percentages print as stated, with a percent sign: "15%". */
export const printedPercent = (percent: number): string => `${percent}%`;

/*
 * Rows in date order: "provide the required information for each event
 * separately ... in chronological date order" (part-iii-2::b01, part-iv-2::b02,
 * part-v-2::b03). The engine orders Parts I and II the same way. A stable sort:
 * events of one day keep the order recorded.
 */
export const inDateOrder = <Row extends { date: string }>(
  rows: readonly Row[] | undefined,
): Row[] =>
  [...(rows ?? [])].sort((first, second) =>
    first.date < second.date ? -1 : first.date > second.date ? 1 : 0,
  );
