import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleMCopy } from "./copies.js";

export interface Form8858ScheduleMFilingInfo extends BaseFilingInfo {
  /* Every Schedule M of the return, one per entity (copies.ts); undefined when the schedule does not file. */
  form8858ScheduleMCopies?: ScheduleMCopy[];
  /* Why no copy can be figured: the schedule files by decision with no entity that completes it. */
  form8858ScheduleMGap?: string;
  /* The copy being printed: an index into form8858ScheduleMCopies (the first when absent). */
  form8858ScheduleMCopyIndex?: number;
}
