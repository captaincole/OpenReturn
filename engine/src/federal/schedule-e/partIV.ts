/*
 * Part IV, lines 38 and 39: income or loss from a residual interest in a REMIC
 * (irs-1040se-inst-2025::sec::part-iv::b01, ::part-iv-2::b01, ::part-iv-2::b02).
 * Hand-written (MANUAL EDIT): the bindings spread partIVBindings. Each column
 * copies the year's total of the REMIC's Schedules Q (facts/kinds/remicResidualInterest.ts).
 */

import type { FormAccessor } from "../../defineForm.js";
import type { ParsedRemicResidualInterest, RemicResidualInterestFact } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { remicsOnScheduleE } from "./excessInclusion.js";
import type { ScheduleEFilingInfo } from "./filingInfo.js";
import type { PartIBindings } from "./lines.js";
import type { ScheduleE } from "./types.js";

type Form = FormAccessor<ScheduleE>;
type Info = ScheduleEFilingInfo;
type Fn = (form: Form, info: Info) => unknown;

export const MORE_THAN_ONE_REMIC_GAP =
  "More than one REMIC: line 38 needs a continuation sheet in the format of Part IV (irs-1040se-inst-2025::sec::part-iv::b01), which the engine does not write. Line 39 holds the combined totals.";

/* The one REMIC that line 38's row shows; undefined with none; the gap with more than one. */
function lineRemic(info: Info): RemicResidualInterestFact | Unsupported | undefined {
  const remics = remicsOnScheduleE(info);
  if (remics.length === 0) return undefined;
  return remics.length === 1 ? remics[0] : unsupported(MORE_THAN_ONE_REMIC_GAP);
}

/* One column of line 38, read from the REMIC's answers; blank while the answer waits. */
function column(read: (value: ParsedRemicResidualInterest) => unknown): Fn {
  return (_, info) => {
    const remic = lineRemic(info);
    if (remic === undefined || "unsupported" in remic) return remic;
    return read(remic.value);
  };
}

/*
 * Line 39: "Combine columns (d) and (e) only" (face-part-iv::b01), the combined
 * totals of every REMIC (part-iv-2::b01). Column (c) stays out: "Do not include
 * the amount shown in column (c) in the total on Schedule E, line 39" (part-iv-2::b02).
 * Each REMIC's amounts are rounded as its row prints. Blank while an amount waits.
 */
export function remicIncome(info: Info): number | undefined {
  const remics = remicsOnScheduleE(info);
  if (remics.length === 0) return undefined;
  const waits = remics.some(
    ({ value }) => value.taxableIncomeOrNetLoss === undefined || value.line3bIncome === undefined,
  );
  if (waits) return undefined;
  return sum(
    ...remics.map(({ value }) =>
      sum(roundDollars(value.taxableIncomeOrNetLoss), roundDollars(value.line3bIncome)),
    ),
  );
}

/* REMIC income or loss "is not income or loss from a passive activity" (part-iv-2::b01): no Form 8582 reads it. */
export function partIVBindings(): PartIBindings {
  const out: Record<string, Fn> = {
    "1.line.38_col_a_name": column((value) => value.remicName),
    "1.line.38_col_b_ein": column((value) => value.remicEin),
    // Column (c) is the excess inclusion, 0 or more (facts/kinds/remicResidualInterest.ts).
    "1.line.38_col_c_excess_inclusion": column((value) =>
      (value.excessInclusion ?? -1) >= 0 ? roundDollars(value.excessInclusion) : undefined,
    ),
    "1.line.38_col_d_taxable_income": column((value) => roundDollars(value.taxableIncomeOrNetLoss)),
    "1.line.38_col_e_schedules_q_income": column((value) => roundDollars(value.line3bIncome)),
    "1.line.39_remic_income_combined": (_, info) => remicIncome(info),
  };
  return out as PartIBindings;
}
