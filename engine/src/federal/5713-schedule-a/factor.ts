/*
 * Schedule A (Form 5713) for the forms that read it: the copy being filled,
 * and the international boycott factor of each schedule. Line 3 is entered
 * "here and on Schedule C (Form 5713)" (irs-5713-scha-form-2025::sec::face-page-1::b02):
 * on line 2a(2) to reduce the foreign tax credit, line 3a(4), 4a(2), 5a(2) or
 * 6b for the other benefits (irs-5713-scha-form-2025::sec::line-3::b01).
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { Form5713ScheduleAFilingInfo } from "./filingInfo.js";
import type { ScheduleACopy } from "./schedules.js";

/* The copy the evaluator fills: the first when it names none. */
export function scheduleACopyOf(info: Form5713ScheduleAFilingInfo): ScheduleACopy | undefined {
  return info.form5713ScheduleACopies?.[info.form5713ScheduleACopyIndex ?? 0];
}

/* One schedule's factor, Schedule A line 3, to four places; a gap when its amounts contradict line 2. */
export interface InternationalBoycottFactorOfSchedule {
  boycottedCountry: string;
  factor: number | Unsupported;
}

/*
 * The international boycott factor of each Schedule A, in the order the copies
 * print. Undefined while Schedule A does not file or waits for an answer; a
 * gap when no schedule can be figured. With more than one boycott, each
 * schedule has its own factor: how Schedule C applies several is its own rule.
 */
export function internationalBoycottFactors(
  info: Form5713ScheduleAFilingInfo,
): InternationalBoycottFactorOfSchedule[] | Unsupported | undefined {
  if (info.mustFile?.["form-5713-schedule-a"]?.value !== true) return undefined;
  if (info.form5713ScheduleAGap !== undefined) return unsupported(info.form5713ScheduleAGap);
  return info.form5713ScheduleACopies?.map((copy) => ({
    boycottedCountry: copy.boycottedCountry,
    factor: typeof copy.lines.line3 === "string" ? unsupported(copy.lines.line3) : copy.lines.line3,
  }));
}
