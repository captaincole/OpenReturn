/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471SchedulePFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleP } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleP, Form5471SchedulePFilingInfo>("form-5471-schedule-p", {
    bindings: {},
  });
}
