/*
 * What Form 1116 line 10 takes from Schedule B: line 3, column (xiv), for the
 * category, figured from the stated answer alone (lines 1 to 3 read no other
 * line), so Form 1116's resolver can read it before any line is computed.
 */

import {
  getForeignTaxCarryoverByYear,
  type ForeignTaxCarryoverCategory,
} from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { isGap } from "../1116/lines.js";
import { adjustedCarryoverTotal, priorYearLines } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

export const NOT_WELL_FORMED =
  "The foreign tax carryover by year is not well formed: each year must be 2015 to 2024, each carryover at least 0, each adjustment a number, and each other adjustment must have a description.";

/*
 * Schedule B line 3, column (xiv) (irs-1116-schb-inst-2025::sec::line-3::b01:
 * "It is included on Form 1116, Part III, line 10"); undefined with no
 * per-year answer, or unsupported when the per-year answer is malformed or
 * produces a Schedule B gap so Form 1116 carries the gap instead of falling
 * back to the single-amount carryover or electing out (1116-schedule-b-F3).
 */
export function scheduleBCarryover(
  facts: ReadonlyArray<FactRow>,
  category: ForeignTaxCarryoverCategory,
): number | Unsupported | undefined {
  const answer = getForeignTaxCarryoverByYear(facts, category);
  if (answer === undefined) return undefined;
  if (answer === null) return unsupported(NOT_WELL_FORMED);
  const lines = priorYearLines(answer);
  return isGap(lines) ? lines : adjustedCarryoverTotal(lines);
}
