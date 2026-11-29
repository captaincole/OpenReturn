/*
 * What Schedule C (Form 5713) reads from this schedule: line o, columns (4)
 * to (7), added over every Schedule B of the return (one for each boycott).
 * "Enter the column (4) total on Schedule C (Form 5713), line 2b", column (5)
 * on line 3b, column (6) on line 4b, column (7) on line 5b
 * (irs-5713-schb-form-2025::sec::columns-1-through-7::b02, b03).
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { Form5713FilingInfo } from "../5713/filingInfo.js";
import type { Form5713ScheduleBFilingInfo } from "./filingInfo.js";
import { overflows, ROWS_PER_SCHEDULE, type ScheduleBColumnTotals } from "./lines.js";

export type { ScheduleBColumnTotals } from "./lines.js";

export const TABLE_OVERFLOWS = (boycott: string) =>
  `Schedule B (Form 5713) for the boycott of ${boycott} has more boycott operations than its ${ROWS_PER_SCHEDULE} rows, and the schedule gives no rule for more ("Use a separate line for each operation", irs-5713-schb-form-2025::sec::face-page-1::b01): the engine writes no continuation sheet.`;

/*
 * The totals for Schedule C lines 2b, 3b, 4b and 5b: undefined while the
 * schedule does not file or waits for an answer; a gap when it cannot be
 * filled. A blank total is a column with no amount.
 */
export function specificallyAttributableTotals(
  info: Form5713ScheduleBFilingInfo & Form5713FilingInfo,
): ScheduleBColumnTotals | Unsupported | undefined {
  if (info.mustFile?.["form-5713-schedule-b"]?.value !== true) return undefined;
  if (info.form5713Gap !== undefined) return unsupported(info.form5713Gap);
  if (info.form5713ScheduleBGap !== undefined) return unsupported(info.form5713ScheduleBGap);
  const schedules = info.form5713ScheduleB;
  if (schedules === undefined) return undefined;
  const full = schedules.copies.find(overflows);
  if (full !== undefined) return unsupported(TABLE_OVERFLOWS(full.boycottedCountry));
  return schedules.totals;
}
