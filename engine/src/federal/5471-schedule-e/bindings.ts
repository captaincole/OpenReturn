/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5471ScheduleEFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleE } from "./types.js";

export function register(): void {
  defineForm<Form5471ScheduleE, Form5471ScheduleEFilingInfo>("form-5471-schedule-e", {
    bindings: {},
  });
}
