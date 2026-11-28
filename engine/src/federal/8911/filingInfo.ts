import type { Form8911ScheduleAFilingInfo } from "../8911-schedule-a/filingInfo.js";

/* Form 8911 reads the Schedules A (refuelingSchedulesA, from Schedule A's resolver). */
export interface Form8911FilingInfo extends Form8911ScheduleAFilingInfo {
  /* Line 2: the code AO credits of the Schedules K-1 (Form 1065 box 15, Form 1120-S box 13), cents kept; undefined with none. */
  refuelingK1Credit?: number;
}
