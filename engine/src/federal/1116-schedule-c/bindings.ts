/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1116ScheduleCFilingInfo } from "./filingInfo.js";
import type { Form1116ScheduleC } from "./types.js";

export function register(): void {
  defineForm<Form1116ScheduleC, Form1116ScheduleCFilingInfo>("form-1116-schedule-c", {
    bindings: {},
  });
}
