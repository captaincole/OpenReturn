/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleRFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleR } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleR, Form5471ScheduleRFilingInfo>("form-5471-schedule-r", {
    bindings: {},
  });
}
