/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleHFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleH } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleH, Form5471ScheduleHFilingInfo>("form-5471-schedule-h", {
    bindings: {},
  });
}
