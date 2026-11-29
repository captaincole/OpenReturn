/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleI1FilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleI1 } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleI1, Form5471ScheduleI1FilingInfo>("form-5471-schedule-i-1", {
    bindings: {},
  });
}
