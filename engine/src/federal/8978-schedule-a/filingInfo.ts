import type { BaseFilingInfo } from "../../filingInfo.js";
import type { ScheduleAPage } from "./pages.js";

/* The Schedules A of the return, in the order of the Forms 8978 (pages.ts). */
export interface Form8978ScheduleAPlan {
  pages: ScheduleAPage[];
  /* Why the engine cannot list the adjustments; every line but the name and TIN is a gap. */
  gap?: string;
}

export interface Form8978ScheduleAFilingInfo extends BaseFilingInfo {
  /* Undefined when the schedule does not file. */
  form8978ScheduleA?: Form8978ScheduleAPlan;
  /* The schedule being printed; 0 when absent. */
  form8978ScheduleAPageIndex?: number;
}
