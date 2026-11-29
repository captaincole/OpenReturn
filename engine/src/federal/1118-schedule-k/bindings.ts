/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1118ScheduleKFilingInfo } from "./filingInfo.js";
import type { Form1118ScheduleK } from "./types.js";

export function register(): void {
  defineForm<Form1118ScheduleK, Form1118ScheduleKFilingInfo>("form-1118-schedule-k", {
    bindings: {},
  });
}
