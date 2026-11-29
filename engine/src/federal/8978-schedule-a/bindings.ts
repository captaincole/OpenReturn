/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8978ScheduleAFilingInfo } from "./filingInfo.js";
import type { Form8978ScheduleA } from "./types.js";

export function register(): void {
  defineForm<Form8978ScheduleA, Form8978ScheduleAFilingInfo>("form-8978-schedule-a", {
    bindings: {},
  });
}
