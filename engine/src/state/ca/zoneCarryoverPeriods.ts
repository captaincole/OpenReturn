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
 * still run, and the form names the gap (the engine does not track the years
 * of each extension, nor which carryover they extended).
 */

/* The first loss year whose zone NOL carries 20 years; a loss before it carries 15. */
export const FIRST_20_YEAR_ZONE_NOL_YEAR = 2008;

/* A stated yes or no; undefined for anything else (not stated yet). */
export const answerOf = (value: unknown): boolean | undefined =>
  typeof value === "boolean" ? value : undefined;

/* The answer on the period of a sales or use tax credit is asked: a stated carryover above 0. */
export const asksSalesCreditPeriod = (stated: number | undefined): boolean => (stated ?? 0) > 0;

/*
 * The sales or use tax credit carryover the form reads: 0 when the stated
 * carryover has run out ("no" extension), the stated amount when its period
 * was extended or it is 0, undefined while the amount or the answer waits.
 */
export function salesCreditInPeriod(
  stated: number | undefined,
  periodExtended: boolean | undefined,
): number | undefined {
  if (!asksSalesCreditPeriod(stated)) return stated;
  if (periodExtended === undefined) return undefined;
  return periodExtended ? stated : 0;
}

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
