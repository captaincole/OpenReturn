/*
 * The carryover periods of the former zone credits and losses (FTB 3805Z,
 * FTB 3807, FTB 3809), and the shared answers that tell whether a period can
 * have been extended: CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn for a
 * credit, CA_NOL_SUSPENSION_KEYS.deniedOnEarlierReturn for a loss. The
 * resolvers apply them, so every reader of a form's filing info sees only a
 * carryover that is still within its period.
 *
 * A sales or use tax credit: no zone could generate one after 2013, and "The
 * portion of any ... sales or use tax credit ... remaining for carryover to
 * taxable years beginning on or after January 1, 2014, shall be carried over
 * only to the succeeding 10 taxable years"
 * (ca-3805z-booklet-2025::sec::ez-credits-carryover-period::b01,
 * ca-3807-booklet-2025::sec::lambra-credits-carryover-period::b01,
 * ca-3809-booklet-2025::sec::targeted-tax-area-tta-credits-carryover-period::b01).
 * Its last year is 2023. Only a business credit limitation extends it: "The
 * carryover period for any credit that is not allowed due to the application
 * of this section shall be increased by the number of taxable years the
 * credit or any portion thereof was not allowed" (2008 and 2009:
 * ca-rtc-2025::sec::s17039.2::e; 2020 and 2021: ::s17039.3::f; 2024 on:
 * ::s17039.4::i).
 *
 * A zone NOL from a year before 2008: "can carry the NOL forward 15 years"
 * (ca-3807-booklet-2025::sec::part-iii-net-operating-loss-nol-carryover-and-deduction::b05,
 * ca-3809-booklet-2025::sec::part-iii-net-operating-loss-nol-carryover-and-deduction::b05),
 * so its last year is 2022 at the latest (FIRST_20_YEAR_ZONE_NOL_YEAR). Only
 * an NOL suspension extends it, "For any ... carryover of a net operating loss for which a deduction is
 * denied by subdivision (a)" (2002 and 2003: ca-rtc-2025::sec::s17276.3::b;
 * 2008 to 2011: ::s17276.21::b; 2020 and 2021: ::s17276.23::b; 2024 on:
 * ::s17276.24::b).
 *
 * So each answer is asked only when such a carryover is above 0. "No": no
 * limitation or suspension ever denied a credit or a loss, the period was
 * never extended, and the carryover has run out. "Yes": the carryover may
 * still run. For a credit the taxpayer then states how much the extension
 * kept (CarryoverInPeriod below); for a loss the form names the gap (the
 * engine does not track the years of each extension, nor which carryover
 * they extended).
 */

import type { CaCreditCarryoverPeriodParts } from "../../facts/index.js";
import { atLeast } from "../../money.js";

/* The first loss year whose zone NOL carries 20 years; a loss before it carries 15. */
export const FIRST_20_YEAR_ZONE_NOL_YEAR = 2008;

/* A stated yes or no; undefined for anything else (not stated yet). */
export const answerOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

/* The answer on the period of a sales or use tax credit is asked: a stated carryover above 0. */
export const asksSalesCreditPeriod = (stated: number | undefined): boolean => (stated ?? 0) > 0;

/*
 * DECISION (2026-12-11, by the author, ca-1): a zone credit carryover (FTB
 * 3805Z, 3807, 3808, 3809) that can hold a credit past its period is split by
 * two stated parts: the part that ran out before 2025 leaves Schedule Z
 * column (b), and the part that ends with 2025 is used first, so what 2025
 * neither uses nor has disallowed by the 2025 limitation leaves column (g).
 * - Column (b) is "the total prior year credit carryover from prior year's
 *   Schedule Z, Part II, line 8B [9B], column (g)"
 *   (ca-3805z-booklet-2025::sec::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b01, ::b03),
 *   and column (g) "is the amount of credit that can be carried over to
 *   future years" (::b02): one total, with no line for a part that ran out.
 * - The carryover period: a credit "shall be carried over only to the
 *   succeeding 10 taxable years" (::ez-credits-carryover-period::b01; the
 *   LAMBRA, MEA and TTA booklets say the same), longer only "by the number of taxable years
 *   the credit or any portion thereof was not allowed" under a business
 *   credit limitation (ca-rtc-2025::sec::s17039.3::f, ::s17039.4::i); and
 *   "Apply the carryover to the earliest taxable year possible"
 *   (ca-3805z-booklet-2025::sec::carryover::b01).
 * The engine follows the period. Last year's total does not say which part
 * is how old, so the taxpayer states the two parts from the records of the
 * credit: asked for a hiring credit whose earliest year is 2015 or before,
 * and for a sales or use tax credit whose period a limitation extended. A
 * credit that ran out is no carryover (decisions 3805z-1, 3807-1, 3809-1),
 * and the oldest credit is used first. A part the 2025 limitation disallowed
 * keeps one more year.
 */
export interface CarryoverInPeriod {
  /* Column (b): the stated carryover less the part that ran out before 2025. */
  amount: number;
  /* The part of `amount` whose period ends with 2025. */
  endsIn2025: number;
}

/* The last year of a hiring credit that can have run out or end with 2025: its 10 years end by 2025. */
export const LAST_HIRING_YEAR_ENDING_BY_2025 = 2015;

const allCarriesOn = (amount: number): CarryoverInPeriod => ({ amount, endsIn2025: 0 });

/* The carryover less the stated parts; undefined while they wait or when they add to more than it. */
function carryoverByParts(
  stated: number,
  parts: CaCreditCarryoverPeriodParts | undefined,
): CarryoverInPeriod | undefined {
  if (parts === undefined || parts.expired + parts.endsIn2025 > stated) return undefined;
  return { amount: stated - parts.expired, endsIn2025: parts.endsIn2025 };
}

/* The parts of a hiring credit carryover are asked: above 0 with its earliest year 2015 or before. */
export const asksHiringPeriodParts = (
  stated: number | undefined,
  earliestYear: number | undefined,
): boolean =>
  (stated ?? 0) > 0 &&
  earliestYear !== undefined &&
  earliestYear <= LAST_HIRING_YEAR_ENDING_BY_2025;

/*
 * The hiring credit carryover the form reads: all of it from a year after
 * 2015, else the stated amount less the part that ran out. Undefined while the
 * amount, its earliest year or the parts wait.
 */
export function hiringCreditInPeriod(
  stated: number | undefined,
  earliestYear: number | undefined,
  parts: CaCreditCarryoverPeriodParts | undefined,
): CarryoverInPeriod | undefined {
  if (stated === undefined) return undefined;
  if (stated <= 0) return allCarriesOn(stated);
  if (earliestYear === undefined) return undefined;
  if (!asksHiringPeriodParts(stated, earliestYear)) return allCarriesOn(stated);
  return carryoverByParts(stated, parts);
}

/* The parts of a sales or use tax credit carryover are asked: above 0, and a limitation extended a period. */
export const asksSalesPeriodParts = (
  stated: number | undefined,
  periodExtended: boolean | undefined,
): boolean => asksSalesCreditPeriod(stated) && periodExtended === true;

/*
 * The sales or use tax credit carryover the form reads: 0 when it ran out with
 * no extension ("no"), the stated amount less the part that ran out with one
 * ("yes", from the parts). Undefined while the amount, the answer or the
 * parts wait.
 */
export function salesCreditPeriod(
  stated: number | undefined,
  periodExtended: boolean | undefined,
  parts: CaCreditCarryoverPeriodParts | undefined,
): CarryoverInPeriod | undefined {
  if (stated === undefined) return undefined;
  if (!asksSalesCreditPeriod(stated)) return allCarriesOn(stated);
  if (periodExtended === undefined) return undefined;
  if (!periodExtended) return allCarriesOn(0);
  return carryoverByParts(stated, parts);
}

/*
 * The part of one carryover line that column (g) does not carry past 2025
 * (decision ca-1): the part ending with 2025 that this year neither used nor
 * had disallowed by the 2025 business credit limitation.
 */
export const lostAfter2025 = (endsIn2025: number, used: number, disallowedByLimit = 0): number =>
  atLeast(0, endsIn2025 - used - disallowedByLimit);

/* The loss year and amount of one NOL row, whatever the form calls them. */
export interface ZoneNolRowShape<Row> {
  year: (row: Row) => number;
  amount: (row: Row) => number;
  /* The first loss year the form's worksheet prints; an earlier row is the form's own gap. */
  firstYear: number;
}

/* A row from 2001 to 2007 with a carryover above 0: its 15-year period can have run out. */
export const isFifteenYearNol = <Row>(row: Row, shape: ZoneNolRowShape<Row>): boolean =>
  shape.amount(row) > 0 &&
  shape.year(row) >= shape.firstYear &&
  shape.year(row) < FIRST_20_YEAR_ZONE_NOL_YEAR;

/* The answer on the period of the losses from before 2008 is asked: such a row is above 0. */
export const asksPre2008NolPeriod = <Row>(
  rows: readonly Row[] | undefined,
  shape: ZoneNolRowShape<Row>,
): boolean => (rows ?? []).some((row) => isFifteenYearNol(row, shape));

/*
 * The NOL rows the form reads: without the rows from before 2008 when their
 * period was never extended ("no"), all rows when it was ("yes") or when no
 * such row is above 0, undefined while the rows or the answer wait.
 */
export function nolRowsInPeriod<Row>(
  rows: Row[] | undefined,
  shape: ZoneNolRowShape<Row>,
  periodExtended: boolean | undefined,
): Row[] | undefined {
  if (rows === undefined || !asksPre2008NolPeriod(rows, shape)) return rows;
  if (periodExtended === undefined) return undefined;
  return periodExtended ? rows : rows.filter((row) => !isFifteenYearNol(row, shape));
}
