/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1118ScheduleLFilingInfo } from "./filingInfo.js";
import type { Form1118ScheduleL } from "./types.js";

export function register(): void {
  defineForm<Form1118ScheduleL, Form1118ScheduleLFilingInfo>("form-1118-schedule-l", {
    bindings: {},
  });
}
