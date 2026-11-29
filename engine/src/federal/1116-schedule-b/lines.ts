/*
 * Schedule B (Form 1116) as pure arithmetic: one row of amounts for each line,
 * one cell for each earlier tax year (2015 first) and one for the current
 * year. Whole dollars. The form enters lines 4, 5 and 7 as negative numbers,
 * and so do these rows.
 */

import {
  CARRYOVER_YEARS,
  type AmountsByYear,
  type ForeignTaxCarryoverByYearValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";

/* A cell: an amount, or blank. */
export type Cell = number | undefined;

/* A line: one cell for each year of CARRYOVER_YEARS, then column (xiii), the current year. */
export interface Row {
  years: Cell[];
  current?: Cell;
}

/* Columns (i) to (vi) are on page 1: the first six years. */
export const PAGE_ONE_YEARS = 6;
/* Lines 2c to 2g: five rows for other adjustments (irs-1116-schb-inst-2025::sec::line-2b::b01). */
export const OTHER_ADJUSTMENT_ROWS = 5;
/* Column (xii), the 1st preceding tax year (2024): line 2a's only year column (line-2a::b01). */
const FIRST_PRECEDING = CARRYOVER_YEARS.length - 1;
/* Column (i), the 10th preceding tax year (2015): line 5's only year column (line-5::b01). */
const TENTH_PRECEDING = 0;

/* Column (vii), and column (viii) that repeats it: "add columns (i) through (vi)". */
export const pageOneSubtotal = (row: Row): Cell =>
  sumOrBlank(...row.years.slice(0, PAGE_ONE_YEARS));

/* Column (xiv): "add columns (viii) through (xiii)". */
export const rowTotal = (row: Row): Cell =>
  sumOrBlank(pageOneSubtotal(row), ...row.years.slice(PAGE_ONE_YEARS), row.current);

/* An amount entered as a negative number, never -0. */
const negative = (amount: number) => (amount === 0 ? 0 : -amount);

/* A stated amount for each year, whole dollars; a year not stated is blank, or 0 with `zero`. */
function rowOf(amounts: AmountsByYear | undefined, zero: boolean): Row {
  return {
    years: CARRYOVER_YEARS.map((year) => {
      const amount = amounts?.[String(year)];
      return amount === undefined ? (zero ? 0 : undefined) : roundDollars(amount);
    }),
  };
}

export interface OtherAdjustmentRow {
  description: string;
  row: Row;
}

export interface PriorYearLines {
  line1: Row;
  /* Line 2a, column (xii) only; blank with no estimated carryback last year. */
  line2a: Row;
  line2b: Row;
  /* Lines 2c to 2g, in the order stated. */
  otherAdjustments: OtherAdjustmentRow[];
  line3: Row;
  /* 2024 carried tax back to 2023 (a line 2a estimate or actual above 0). */
  carriedBackFrom2024: boolean;
}

/*
 * Line 2a: "the difference between any estimated carryback amount you may
 * have used on your prior year carryover schedule ... and the actual
 * carryback amount" (irs-1116-schb-inst-2025::sec::line-2a::b01, b02): the
 * estimate less the actual, so an estimate above the actual is positive
 * (Sam: $20 − $15 = $5).
 */
export function carrybackAdjustment(estimated: number, actual: number): number {
  return roundDollars(estimated) - roundDollars(actual);
}

const TOO_MANY_ADJUSTMENTS =
  "More than five other adjustments to line 1 are stated, and the form has five rows for them (lines 2c to 2g; irs-1116-schb-inst-2025::sec::line-2b::b01).";
const NEGATIVE_CARRYOVER =
  "An adjustment takes a year's carryover below 0 on line 3, and the instructions give no rule for a negative carryover (irs-1116-schb-inst-2025::sec::line-3::b01).";

/*
 * Lines 1 to 3 (irs-1116-schb-inst-2025::sec::line-1::b01, line-2::b01,
 * line-3::b01): last year's line 8 by year, the adjustments since that return,
 * and line 3 = line 1 + every line 2, column by column.
 */
export function priorYearLines(
  answer: ForeignTaxCarryoverByYearValue,
): PriorYearLines | Unsupported {
  const others = answer.otherAdjustments ?? [];
  if (others.length > OTHER_ADJUSTMENT_ROWS) return unsupported(TOO_MANY_ADJUSTMENTS);
  const line1 = rowOf(answer.carryover, true);
  const pair = answer.carrybackFrom2024;
  const line2a: Row = {
    years: CARRYOVER_YEARS.map((_, index) =>
      index === FIRST_PRECEDING && pair
        ? carrybackAdjustment(pair.estimated, pair.actual)
        : undefined,
    ),
  };
  const line2b = rowOf(answer.redeterminations, false);
  const otherAdjustments = others.map((each) => ({
    description: each.description,
    row: rowOf(each.amounts, false),
  }));
  const adjustments = [line2a, line2b, ...otherAdjustments.map((each) => each.row)];
  const line3: Row = {
    years: line1.years.map((amount, index) =>
      sum(amount, ...adjustments.map((row) => row.years[index])),
    ),
  };
  if (line3.years.some((amount) => (amount ?? 0) < 0)) return unsupported(NEGATIVE_CARRYOVER);
  const carriedBackFrom2024 = pair !== undefined && (pair.estimated > 0 || pair.actual > 0);
  return { line1, line2a, line2b, otherAdjustments, line3, carriedBackFrom2024 };
}

/* Lines 1 to 3 with nothing carried: the stated one-amount carryover is 0. */
export function noPriorYearCarryover(): PriorYearLines {
  const zeros: Row = { years: CARRYOVER_YEARS.map(() => 0) };
  const blank: Row = { years: CARRYOVER_YEARS.map(() => undefined) };
  return {
    line1: zeros,
    line2a: blank,
    line2b: blank,
    otherAdjustments: [],
    line3: zeros,
    carriedBackFrom2024: false,
  };
}

const NO_ROOM_IN_2024 =
  "A carryback to 2024 is stated, but last year's Schedule B shows that 2024 had no excess limitation left to take it: line 1 carries an amount (2024's own carryover, or an earlier year's carryover that 2024 could not absorb), or 2024 carried tax back to 2023 (irs-1116-schb-inst-2025::sec::line-7::b01; irs-pub-514-2025::sec::carryback-and-carryover::b03).";

/*
 * Line 7 needs room in 2024: "that first preceding tax year must be an excess
 * limitation year" (irs-1116-schb-inst-2025::sec::line-7::b01), and the
 * carryback goes only "up to the excess limit in that year"
 * (irs-pub-514-2025::sec::carryback-and-carryover::b02). Last year's line 8
 * (this year's line 1) shows there was none left in two ways. Column (xii) is
 * 2024's own line 6 less line 7, and line 6 is completed only with excess
 * foreign taxes (line-6::b01); a carryback from 2024 to 2023 (line 2a) means
 * the same. An earlier column is a carryover that 2024 could not absorb, and
 * an earlier year's carryover takes 2024's excess limitation before this
 * year's carryback ("The carryover reduces your excess limit in that year to
 * zero", carryback-and-carryover::b03; 26 U.S.C. 904(c),
 * usc-26-2025::sec::s904::c). A stated carryback above 0 is then a gap.
 */
export function carrybackWithNoRoom(
  prior: PriorYearLines,
  carryback: number,
): Unsupported | undefined {
  if (roundDollars(carryback) <= 0) return undefined;
  const carried = prior.line1.years.some((amount) => (amount ?? 0) > 0);
  return carried || prior.carriedBackFrom2024 ? unsupported(NO_ROOM_IN_2024) : undefined;
}

/* Form 1116 line 10: "The total amount on line 3, column (xiv)" (line-3::b01). */
export const adjustedCarryoverTotal = (lines: PriorYearLines): number => rowTotal(lines.line3) ?? 0;

/*
 * Line 4 (irs-1116-schb-inst-2025::sec::line-4-2::b01): "Starting with column
 * (i)", each column uses its line 3 amount up to the excess limitation less
 * what the earlier columns used. Positive amounts here; the row negates them.
 */
export function carryoverUsed(line3: readonly number[], excessLimitation: number): number[] {
  return line3.reduce<{ used: number[]; left: number }>(
    (state, amount) => {
      const used = Math.min(atLeast(0, amount), state.left);
      return { used: [...state.used, used], left: state.left - used };
    },
    { used: [], left: atLeast(0, excessLimitation) },
  ).used;
}

export interface CurrentYearLines {
  line4: Row;
  line5: Row;
  line6: Row;
  line7: Row;
  line8: Row;
}

const CARRYBACK_OVER_LINE_6 =
  "The stated carryback to 2024 is more than the foreign tax carryover generated this year (line 6), and line 7 carries back only a part of line 6 (irs-1116-schb-inst-2025::sec::line-7::b01).";

const blankRow = (): Row => ({ years: CARRYOVER_YEARS.map(() => undefined) });

/*
 * DECISION (2026-11-28, by the author, 1116-schedule-b-1): the sign of line 5, the 10th
 * preceding year's carryover that expires. The instructions: "For the 10th
 * preceding tax year (column (i)), combine lines 3 and 4 and enter the result
 * on line 5, column (i)" (irs-1116-schb-inst-2025::sec::line-5::b01), a
 * positive result. The form face: line 5 "(enter as a negative number)"
 * (irs-1116-schb-face-2025::sec::face-page-1::b02), and line 8 "Combine
 * lines 3 through 7" (face-page-2::b02). The engine enters the result as a
 * negative number: the form's arithmetic wins, and only then is line 8,
 * column (i), the -0- the form prints.
 */
/*
 * Lines 4 to 8 from line 3, the current year's excess (Form 1116 line 23 less
 * lines 9, 12 and 13: above 0 an excess limitation, below 0 excess foreign
 * taxes) and the stated carryback to 2024.
 * Line 4 is completed only with an excess limitation (line-4-2::b01); line 6
 * only with excess foreign taxes, their amount (line-6::b01); line 7 is the
 * stated carryback, only a part of line 6 (line-7::b01); line 5 is column (i)
 * after line 4, which expires (line-5::b01); line 8 combines lines 3 to 7, so
 * column (i) is the -0- the form prints.
 */
export function currentYearLines(
  line3: Row,
  excess: number,
  carryback: number,
): CurrentYearLines | Unsupported {
  const years = line3.years.map((amount) => amount ?? 0);
  const used = excess > 0 ? carryoverUsed(years, excess) : undefined;
  const generated = excess < 0 ? negative(excess) : undefined;
  const carriedBack = roundDollars(carryback);
  if (carriedBack > (generated ?? 0)) return unsupported(CARRYBACK_OVER_LINE_6);
  const expired = years[TENTH_PRECEDING] - (used?.[TENTH_PRECEDING] ?? 0);
  const line4: Row = used ? { years: used.map(negative) } : blankRow();
  const line5: Row = {
    years: CARRYOVER_YEARS.map((_, index) =>
      index === TENTH_PRECEDING ? negative(expired) : undefined,
    ),
  };
  const line6: Row = { ...blankRow(), current: generated };
  const line7: Row = {
    ...blankRow(),
    current: generated === undefined ? undefined : negative(carriedBack),
  };
  const line8: Row = {
    years: years.map((amount, index) => sum(amount, line4.years[index], line5.years[index])),
    current: sum(line6.current, line7.current),
  };
  return { line4, line5, line6, line7, line8 };
}
