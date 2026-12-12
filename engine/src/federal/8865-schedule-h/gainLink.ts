/*
 * Form 1040 line 9 and Schedule H (Form 8865): the gain Part I or Part V
 * recognizes is reported on the Form 4797 or Form 8949 fact the event names
 * (8865/ownership.ts saleLinkWaitsOn). While an event names none, or names a
 * sale that is not recorded, Schedule H lists the key as a missing input and
 * line 9 waits, so the gain is never left out of total income.
 */

import type { Form8865ScheduleHFilingInfo } from "./filingInfo.js";

export const scheduleHGainWaits = (info: Form8865ScheduleHFilingInfo): boolean =>
  info.form8865ScheduleHGainWaits === true;
