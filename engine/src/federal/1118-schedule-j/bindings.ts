/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1118ScheduleJFilingInfo } from "./filingInfo.js";
import type { Form1118ScheduleJ } from "./types.js";

export function register(): void {
  defineForm<Form1118ScheduleJ, Form1118ScheduleJFilingInfo>("form-1118-schedule-j", {
    bindings: {},
  });
}
