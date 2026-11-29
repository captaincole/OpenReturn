/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8865ScheduleHFilingInfo } from "./filingInfo.js";
import type { Form8865ScheduleH } from "./types.js";

export function register(): void {
  defineForm<Form8865ScheduleH, Form8865ScheduleHFilingInfo>("form-8865-schedule-h", {
    bindings: {},
  });
}
