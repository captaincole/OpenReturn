/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1116ScheduleBFilingInfo } from "./filingInfo.js";
import type { Form1116ScheduleB } from "./types.js";

export function register(): void {
  defineForm<Form1116ScheduleB, Form1116ScheduleBFilingInfo>("form-1116-schedule-b", {
    bindings: {},
  });
}
