/*
 * The Form 8866 of the return, from the income forecast look-back fact: each
 * prior year's column, its interest, the totals and the net line, and how many
 * forms the columns need. It follows Form 8697 Part I (federal/8697/plan.ts)
 * rule for rule: the same interest function, the same totals, the same gaps.
 * A problem with the fact is `gap` (every amount line is unsupported); a case
 * the interest rules do not cover is `interestGap` (the interest lines, the
 * totals, the net lines and Schedule 2 line 17n).
 */

import type { IncomeForecastLookBackFactValue } from "../../facts/index.js";
import { interestEndDate, lookBackInterest } from "../8697/interest.js";
import {
  columnInterest,
  columnTotal,
  netInterest,
  type ColumnInterest,
  type NetInterest,
} from "../8697/lines.js";
import {
  COLUMNS_PER_FORM,
  priorYearLines,
  RECOMPUTATION_YEAR,
  type PriorYearLines,
} from "./lines.js";

export interface PlannedColumn {
  taxYear: number;
  lines: PriorYearLines;
  /* Cents kept; empty with an interest gap. */
  interest: ColumnInterest;
}

export interface Form8866Totals {
  /* Line 2(c); undefined when line 2 includes other adjustments. */
  line2Total?: number;
  dueTotal?: number;
  refundTotal?: number;
  net: NetInterest;
}

export interface Form8866Plan {
  value: IncomeForecastLookBackFactValue;
  columns: PlannedColumn[];
  totals?: Form8866Totals;
  /* Why no amount line can be figured. */
  gap?: string;
  /* Why the interest lines and what follows them cannot be figured. */
  interestGap?: string;
  copyCount: number;
}

const PAST_RATE_TABLE =
  "The interest needs a section 6621 overpayment rate for an accrual period the engine's table does not hold (before 1999, or past April 15, 2026; data/underpaymentRates.ts).";
const CARRYOVER_CHANGED =
  "A loss or credit carryback or carryover changes with the look-back (line 1 or line 3 below 0, or a year the fact marks): the interest then runs over other periods (irs-8866-inst-2025::sec::line-3::b01, ::lines-7-and-8::b01, b02), which the engine does not figure.";

/* A problem with the prior years that stops every amount line, or undefined. */
function yearsGap(years: ReadonlyArray<{ taxYear: number }>): string | undefined {
  if (years.length === 0)
    return "The income forecast look-back fact lists no prior year: Form 8866 needs at least one.";
  const seen = new Set<number>();
  for (const { taxYear } of years) {
    if (!Number.isInteger(taxYear) || taxYear >= RECOMPUTATION_YEAR) {
      return `The income forecast look-back fact lists ${taxYear}, which is not a tax year before ${RECOMPUTATION_YEAR}.`;
    }
    if (seen.has(taxYear)) return `The income forecast look-back fact lists ${taxYear} twice.`;
    seen.add(taxYear);
  }
  return undefined;
}

/* The forms the columns need: at least one (::identifying-number::b01, "attach additional Forms 8866"). */
export function copiesFor(columns: number): number {
  let copies = 1;
  while (copies * COLUMNS_PER_FORM < columns) copies += 1;
  return copies;
}

/* Each column's interest on its line 6, or undefined past the rate table. */
function withInterest(
  columns: ReadonlyArray<{ taxYear: number; lines: PriorYearLines }>,
  end: Date,
): PlannedColumn[] | undefined {
  const planned: PlannedColumn[] = [];
  for (const { taxYear, lines } of columns) {
    const change = lines.line6;
    const amount = change === 0 ? 0 : lookBackInterest(Math.abs(change), taxYear, end);
    if (amount === undefined) return undefined;
    planned.push({ taxYear, lines, interest: columnInterest(change, amount) });
  }
  return planned;
}

function totalsOf(columns: ReadonlyArray<PlannedColumn>, line2Total?: number): Form8866Totals {
  const dueTotal = columnTotal(columns.map((column) => column.interest.due));
  const refundTotal = columnTotal(columns.map((column) => column.interest.refunded));
  return { line2Total, dueTotal, refundTotal, net: netInterest(dueTotal, refundTotal) };
}

/* The oldest prior year first: column (a), then (b), then the next form. */
function oldestFirst(value: IncomeForecastLookBackFactValue): IncomeForecastLookBackFactValue {
  const priorYears = [...value.priorYears].sort((first, second) => first.taxYear - second.taxYear);
  return { ...value, priorYears };
}

/* The plan for the fact. */
export function planForm8866(stated: IncomeForecastLookBackFactValue): Form8866Plan {
  const value = oldestFirst(stated);
  const copyCount = copiesFor(value.priorYears.length);
  const gap = yearsGap(value.priorYears);
  if (gap !== undefined) return { value, columns: [], gap, copyCount: 1 };
  const figured = value.priorYears.map((year) => ({
    taxYear: year.taxYear,
    lines: priorYearLines(year),
  }));
  const noInterest = figured.map((column) => ({ ...column, interest: {} }));
  const carryover =
    value.priorYears.some((year) => year.carryoverChanged === true) ||
    figured.some(({ lines }) => lines.line1 < 0 || lines.line3 < 0);
  if (carryover) return { value, columns: noInterest, interestGap: CARRYOVER_CHANGED, copyCount };
  const end = interestEndDate(RECOMPUTATION_YEAR, value.filedAndPaidOn);
  const columns = withInterest(figured, end);
  if (columns === undefined)
    return { value, columns: noInterest, interestGap: PAST_RATE_TABLE, copyCount };
  /*
   * DECISION (2026-11-28, by the author, 8866-1): line 2, column (c). The
   * column heading: "(c) Totals (Add columns (a) and (b))"
   * (irs-8866-face-2025::sec::face-page-1::b02). The line 2 instruction: "If there are no adjustments
   * besides the look-back adjustments, the sum of all line 2 amounts should be
   * zero and reflected in column 2(c)" (irs-8866-inst-2025::sec::line-2::b01),
   * which counts the recomputation-year column too. The engine adds columns (a)
   * and (b) of every Form 8866, as the heading says: the form's arithmetic wins
   * over a sentence that breaks it, and Form 8697 decides the same (row A70).
   * "If there are additional adjustments ..., leave column 2(c) blank" still applies.
   */
  const line2Total =
    value.otherAdjustmentsIncluded === true
      ? undefined
      : columnTotal(columns.map((column) => column.lines.line2));
  return { value, columns, totals: totalsOf(columns, line2Total), copyCount };
}
