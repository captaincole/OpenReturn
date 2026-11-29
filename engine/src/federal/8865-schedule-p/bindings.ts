/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8865SchedulePFilingInfo } from "./filingInfo.js";
import type { Form8865ScheduleP } from "./types.js";

export function register(): void {
  defineForm<Form8865ScheduleP, Form8865SchedulePFilingInfo>("form-8865-schedule-p", {
    bindings: {},
  });
}
