/*
 * Schedule R's `filesWhenItsLines` (spec.ts; the mechanism is
 * filesWhenItsLines.ts at the engine's root). Schedule R does not change Form
 * 1040 line 11a (it is a nonrefundable credit on Schedule 3 line 6d). When
 * scheduleRAgiFloor is over Table 1's AGI limit because of Schedule 1
 * deductions/losses (early withdrawal penalty, student loan interest, educator
 * expenses, NOL, Form 4797 loss, etc.) or Form 4972/8915-F pension exclusions,
 * this test checks settled Form 1040 line 11a against Table 1's strict ceiling
 * (irs-1040sr-inst-2025::sec::income-limits::b01, ::table-1-income-limits::b01).
 */

import type { LineLookup, LinesVerdict } from "../../filesWhenItsLines.js";
import type { ScheduleRFilingInfo } from "./filingInfo.js";

/*
 * Files when a person on the return may qualify (scheduleRAgiLimit is set) and
 * settled Form 1040 line 11a is strictly below Table 1's AGI ceiling. Waits
 * while Form 1040 line 11a is blank or a gap.
 */
export function scheduleRLinesVerdict(lines: LineLookup, info: ScheduleRFilingInfo): LinesVerdict {
  if (info.scheduleRAgiLimit === undefined) return "does_not_file";
  const line11a = lines("form-1040.line.11a");
  if (line11a === undefined || !line11a.ok || typeof line11a.value !== "number") return "waits";
  return line11a.value < info.scheduleRAgiLimit ? "files" : "does_not_file";
}
