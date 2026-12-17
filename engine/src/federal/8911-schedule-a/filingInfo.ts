import type { RefuelingPropertyFactValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleALines } from "./lines.js";

/* One Schedule A (Form 8911): a property that claims a part of the credit, and its lines. */
export interface RefuelingScheduleA {
  factKey: string;
  property: RefuelingPropertyFactValue;
  lines: ScheduleALines;
  /* Line 13 or line 17 waits on an answer, so its credit does: Form 8911 lines 1 and 4 wait too. */
  amountsWait: boolean;
  /* A Part I answer waits: the location (line 3), the date construction began (line 4) or the GEOID (line 6b). */
  detailsWait: boolean;
  /* Why line 11 (section 179) cannot be figured: <=50% business use, conflict with Form 4562, or Part I limits. */
  section179Gap?: string;
  /* Why the increased business rate (line 13 "Yes") cannot be figured: its Form 7220 is declined or names another form (form7220.ts). */
  pwaGap?: string;
  /* Extra fact keys waited on (e.g., the linked Form 4562 activity when section 179 business income waits). */
  waitingKeys?: string[];
}

export interface Form8911ScheduleAFilingInfo extends BaseFilingInfo {
  /* Every Schedule A of the return, one for each property, in the order recorded; undefined while it does not file. */
  refuelingSchedulesA?: RefuelingScheduleA[];
  /* The copy rendered. */
  form8911ScheduleACopyIndex?: number;
}
