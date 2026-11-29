/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8865ScheduleOFilingInfo } from "./filingInfo.js";
import type { Form8865ScheduleO } from "./types.js";

export function register(): void {
  defineForm<Form8865ScheduleO, Form8865ScheduleOFilingInfo>("form-8865-schedule-o", {
    bindings: {},
  });
}
