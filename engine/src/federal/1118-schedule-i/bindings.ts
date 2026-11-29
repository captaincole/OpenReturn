/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1118ScheduleIFilingInfo } from "./filingInfo.js";
import type { Form1118ScheduleI } from "./types.js";

export function register(): void {
  defineForm<Form1118ScheduleI, Form1118ScheduleIFilingInfo>("form-1118-schedule-i", {
    bindings: {},
  });
}
