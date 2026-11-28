/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8995AScheduleAFilingInfo } from "./filingInfo.js";
import type { Form8995AScheduleA } from "./types.js";

export function register(): void {
  defineForm<Form8995AScheduleA, Form8995AScheduleAFilingInfo>("form-8995-a-schedule-a", {
    bindings: {},
  });
}
