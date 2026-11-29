/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8992ScheduleAFilingInfo } from "./filingInfo.js";
import type { Form8992ScheduleA } from "./types.js";

export function register(): void {
  defineForm<Form8992ScheduleA, Form8992ScheduleAFilingInfo>("form-8992-schedule-a", {
    bindings: {},
  });
}
