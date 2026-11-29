/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleMFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleM } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleM, Form5471ScheduleMFilingInfo>("form-5471-schedule-m", {
    bindings: {},
  });
}
