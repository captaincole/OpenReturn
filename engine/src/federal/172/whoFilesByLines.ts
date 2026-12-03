/*
 * Form 172's `filesWhenItsLines` (spec.ts; the mechanism is filesWhenItsLines.ts
 * at the engine's root). The form figures "the amount of the NOL that is
 * available for carrying back or forward"
 * (irs-172-inst-2025::sec::general-instructions::b01), and Part I says when
 * there is none: "If the result is zero or more, you don't have an NOL" (the
 * form, line 24; Step 2 of ::nol-steps::b01, "If you do not have an NOL, stop
 * here"). So the form files when line 24 holds an NOL, when it shows an NOL
 * carryover from another year (line 23) or a carryback (Part II line 1), and
 * while a line it needs waits or is a gap, so its questions and gaps stay in
 * sight. It does not file when its lines settle with no loss and nothing
 * carried: line 1 at 0 or more, or line 24 blank with no line 23.
 */

import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import type { DerivationResult } from "../../types.js";

const LINE_1 = "form-172.0.part1.1_agi_less_deductions";
const LINE_23 = "form-172.0.part1.23_nol_deduction_other_years";
const LINE_24 = "form-172.0.part1.24_net_operating_loss";
const PART_II_LINE_1 = "form-172.1.part2.1_nol_deduction_2nd_preceding";

const isGap = (result: DerivationResult<unknown> | undefined): boolean =>
  result !== undefined && !result.ok && (result.unsupported === true || !!result.behindGap);

const amountOf = (result: DerivationResult<unknown> | undefined): number | undefined =>
  result?.ok && typeof result.value === "number" ? result.value : undefined;

export function form172LinesVerdict(lines: LineLookup): LinesVerdict {
  const line1 = lines(LINE_1);
  if (isGap(line1)) return "gap";
  const agiLessDeductions = amountOf(line1);
  if (agiLessDeductions === undefined) return "waits";
  if (agiLessDeductions >= 0) return "does_not_file";
  const line24 = lines(LINE_24);
  if (isGap(line24)) return "gap";
  const nol = amountOf(line24) ?? 0;
  const carried = (amountOf(lines(LINE_23)) ?? 0) > 0 || (amountOf(lines(PART_II_LINE_1)) ?? 0) > 0;
  // Part I's lines settle together (figures.ts), so with line 1 known a blank line 24 is no NOL.
  return nol < 0 || carried ? "files" : "does_not_file";
}
