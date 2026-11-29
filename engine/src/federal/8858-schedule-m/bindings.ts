/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8858ScheduleMFilingInfo } from "./filingInfo.js";
import type { Form8858ScheduleM } from "./types.js";

export function register(): void {
  defineForm<Form8858ScheduleM, Form8858ScheduleMFilingInfo>("form-8858-schedule-m", {
    bindings: {},
  });
}
