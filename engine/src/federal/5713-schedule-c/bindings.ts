/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5713ScheduleCFilingInfo } from "./filingInfo.js";
import type { Form5713ScheduleC } from "./types.js";

export function register(): void {
  defineForm<Form5713ScheduleC, Form5713ScheduleCFilingInfo>("form-5713-schedule-c", {
    bindings: {},
  });
}
