/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleG1FilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleG1 } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleG1, Form5471ScheduleG1FilingInfo>("form-5471-schedule-g-1", {
    bindings: {},
  });
}
