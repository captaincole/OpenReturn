/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1065ScheduleDFilingInfo } from "./filingInfo.js";
import type { Form1065ScheduleD } from "./types.js";

export function register(): void {
  defineForm<Form1065ScheduleD, Form1065ScheduleDFilingInfo>("form-1065-schedule-d", {
    bindings: {},
  });
}
