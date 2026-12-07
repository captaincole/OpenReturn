import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleHCopy, ScheduleHGapCopy } from "./copy.js";

export interface Form8865ScheduleHFilingInfo extends BaseFilingInfo {
  /* One copy for each partnership whose Schedule H fact states an event; set only when the form files. */
  form8865ScheduleHCopies?: Array<ScheduleHCopy | ScheduleHGapCopy>;
  /* Which partnership this copy is for (renderCopies sets it); absent means the first. */
  form8865ScheduleHCopyIndex?: number;
  /* Why every field is unsupported: the decision files the form, but no fact states an event. */
  form8865ScheduleHGap?: string;
  /* Why Form 1040 line 9 is unsupported: Schedule H recognizes positive section 721(c) gain with no linked sale fact. */
  form8865ScheduleHIncomeGap?: string;
}
