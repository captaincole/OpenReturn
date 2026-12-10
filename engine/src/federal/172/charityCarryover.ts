/*
 * The charitable contribution carryover on Schedule A line 13 after a 2025
 * farming loss is carried back (law audit finding 172-F34). Part II line 26
 * refigures a carryback year's gifts with modified AGI; when they are more
 * than the gifts deducted (line 27 below 0), they lower line 9 and raise the
 * NOL carried on (line 10), and the year's excess gifts that carry forward
 * shrink by the same amount.
 */

import {
  CARRYOVER_AFTER_NOL_CARRYBACK,
  getNolCarrybackWaiver,
  getNolCarrybackYear,
  NOL_CARRYBACK_YEARS,
  type NolCarrybackYearValue,
} from "../../facts/index.js";
import { num, type ResolverInputs } from "../../resolverInputs.js";
import { isGap } from "./lines.js";
import { carrybackColumn } from "./partII.js";

const CARRYOVER = "charitable.carryover";

export const REDUCED_CARRYOVER_ABOVE_STATED_GAP =
  "The charitable carryover after the farming loss carryback (charitable.carryover_after_nol_carryback) is more than the carryover stated (charitable.carryover): the reduction never raises it.";

/*
 * Line 27 of the year's column is below 0 or a gap. Line 1 changes only line
 * 10, so a column with no loss gives the year's line 27.
 */
function refiguredGiftsAboveDeducted(year: NolCarrybackYearValue | undefined): boolean {
  if (year === undefined) return false;
  const line27 = carrybackColumn(0, year).itemized?.line27;
  if (line27 === undefined) return false;
  return isGap(line27) || line27 < 0;
}

/*
 * The return carries a farming loss back (the waiver is no), and a carryback
 * year's line 27 is below 0 or a gap. The answer is asked from the stated
 * years, before line 10 is known: a column whose loss line 9 absorbs without
 * the refigured gifts asks too, and its answer is the carryover as stated.
 */
export function carrybackRefiguresGifts(inputs: ResolverInputs): boolean {
  if (getNolCarrybackWaiver(inputs.facts) !== false) return false;
  return NOL_CARRYBACK_YEARS.some((year) =>
    refiguredGiftsAboveDeducted(getNolCarrybackYear(inputs.facts, year)),
  );
}

export interface Line13Carryover {
  /* The carryover line 13 takes; undefined while it waits or is a gap. */
  amount?: number;
  /* The answer to ask, with its stated value; empty when the reduction cannot apply. */
  asks: Record<string, number | undefined>;
  waits: boolean;
  gap?: string;
}

/*
 * DECISION (2026-12-10, 172-1): Schedule A line 13 takes a stated answer, the
 * charitable carryover after the reduction, when a carryback refigures gifts.
 * Text A: "For NOL carryover purposes, you must reduce any charitable
 * contributions carryover to the extent that the NOL carryover on line 10 is
 * increased by any adjustment to charitable contributions"
 * (irs-172-inst-2025::sec::line-26-refigured-charitable-contributions::b01):
 * the engine could figure the increase from line 10, but line 10 depends on
 * line 1, and line 1 on this Schedule A, so it needs a second evaluation.
 * Text B: the excess of the contribution year "must be reduced by the amount
 * by which such excess reduces taxable income"
 * (cfr-26-2025::sec::s1.170a-10::d-1), so a later year that used part of the
 * excess changes what is left for 2025; Pub. 526 leaves the carryover of a
 * taxpayer who has "a net operating loss" to a tax practitioner
 * (irs-pub-526-2025::sec::worksheet-2-applying-the-deduction-limits::b14).
 * The owner chose the stated answer over a second evaluation. The answer is
 * the reduced carryover, not the reduction: when 2024 used part of a 2023
 * excess, the change on line 13 differs from the reduction.
 */
export function giftsCarryoverOnLine13(inputs: ResolverInputs): Line13Carryover {
  const stated = num(inputs, CARRYOVER);
  if ((stated ?? 0) <= 0 || !carrybackRefiguresGifts(inputs)) {
    return { amount: stated, asks: {}, waits: false };
  }
  const reduced = num(inputs, CARRYOVER_AFTER_NOL_CARRYBACK);
  const asks = { [CARRYOVER_AFTER_NOL_CARRYBACK]: reduced };
  if (reduced === undefined) return { asks, waits: true };
  if (reduced > (stated ?? 0)) {
    return { asks, waits: false, gap: REDUCED_CARRYOVER_ABOVE_STATED_GAP };
  }
  return { amount: reduced, asks, waits: false };
}
