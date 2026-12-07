import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Unsupported } from "../../types.js";
import type { Form5471Totals } from "./corporations.js";
import type { ScheduleILine6 } from "./scheduleILine6.js";

export interface Form5471FilingInfo extends BaseFilingInfo {
  /* Every foreign corporation's Form 5471; undefined with no foreign corporation fact. */
  form5471?: Form5471Totals;
  /* Schedule I line 6 of each copy, by slug: separate Schedule P's section 986(c) gain (scheduleILine6.ts). */
  form5471ScheduleILine6?: Record<string, ScheduleILine6>;
  /* Set when Form 5713 Schedule C has CFC international boycott subpart F income (5471-F27). */
  form5471BoycottSubpartFGap?: Unsupported;
  /* The copy being printed: an index into form5471.copies (the first when absent). */
  form5471CopyIndex?: number;
}
