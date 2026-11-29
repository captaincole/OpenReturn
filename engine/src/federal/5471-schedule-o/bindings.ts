/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleOFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleO } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleO, Form5471ScheduleOFilingInfo>("form-5471-schedule-o", {
    bindings: {},
  });
}
