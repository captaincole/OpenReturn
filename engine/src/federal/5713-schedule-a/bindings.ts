/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5713ScheduleAFilingInfo } from "./filingInfo.js";
import type { Form5713ScheduleA } from "./types.js";

export function register(): void {
  defineForm<Form5713ScheduleA, Form5713ScheduleAFilingInfo>("form-5713-schedule-a", {
    bindings: {},
  });
}
