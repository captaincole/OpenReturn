/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleJFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleJ } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleJ, Form5471ScheduleJFilingInfo>("form-5471-schedule-j", {
    bindings: {},
  });
}
