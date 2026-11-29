/*
 * What Form 1116 line 10 takes from Schedule B: line 3, column (xiv), for the
 * category, figured from the stated answer alone (lines 1 to 3 read no other
 * line), so Form 1116's resolver can read it before any line is computed.
 */

import {
  getForeignTaxCarryoverByYear,
  type ForeignTaxCarryoverCategory,
} from "../../facts/index.js";
import { isGap } from "../1116/lines.js";
import { adjustedCarryoverTotal, priorYearLines } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Schedule B line 3, column (xiv) (irs-1116-schb-inst-2025::sec::line-3::b01:
 * "It is included on Form 1116, Part III, line 10"); undefined with no
 * per-year answer, or one Schedule B cannot read (its lines are a gap): Form
 * 1116 then takes the one stated carryover, as before.
 */
export function scheduleBCarryover(
  facts: ReadonlyArray<FactRow>,
  category: ForeignTaxCarryoverCategory,
): number | undefined {
  const answer = getForeignTaxCarryoverByYear(facts, category);
  if (answer === undefined || answer === null) return undefined;
  const lines = priorYearLines(answer);
  return isGap(lines) ? undefined : adjustedCarryoverTotal(lines);
}
