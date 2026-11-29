/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8865ScheduleGFilingInfo } from "./filingInfo.js";
import type { Form8865ScheduleG } from "./types.js";

export function register(): void {
  defineForm<Form8865ScheduleG, Form8865ScheduleGFilingInfo>("form-8865-schedule-g", {
    bindings: {},
  });
}
