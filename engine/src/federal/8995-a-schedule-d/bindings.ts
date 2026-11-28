/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8995AScheduleDFilingInfo } from "./filingInfo.js";
import type { Form8995AScheduleD } from "./types.js";

export function register(): void {
  defineForm<Form8995AScheduleD, Form8995AScheduleDFilingInfo>("form-8995-a-schedule-d", {
    bindings: {},
  });
}
