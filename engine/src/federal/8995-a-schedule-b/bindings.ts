/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8995AScheduleBFilingInfo } from "./filingInfo.js";
import type { Form8995AScheduleB } from "./types.js";

export function register(): void {
  defineForm<Form8995AScheduleB, Form8995AScheduleBFilingInfo>("form-8995-a-schedule-b", {
    bindings: {},
  });
}
