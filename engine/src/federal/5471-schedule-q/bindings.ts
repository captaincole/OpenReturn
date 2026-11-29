/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleQFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleQ } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleQ, Form5471ScheduleQFilingInfo>("form-5471-schedule-q", {
    bindings: {},
  });
}
