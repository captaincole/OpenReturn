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
}

export interface Form8911ScheduleAFilingInfo extends BaseFilingInfo {
  /* Every Schedule A of the return, one for each property, in the order recorded; undefined while it does not file. */
  refuelingSchedulesA?: RefuelingScheduleA[];
  /* The copy rendered. */
  form8911ScheduleACopyIndex?: number;
}
