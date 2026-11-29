/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5713ScheduleBFilingInfo } from "./filingInfo.js";
import type { Form5713ScheduleB } from "./types.js";

export function register(): void {
  defineForm<Form5713ScheduleB, Form5713ScheduleBFilingInfo>("form-5713-schedule-b", {
    bindings: {},
  });
}
