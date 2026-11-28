/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form7217FilingInfo } from "./filingInfo.js";
import type { Form7217 } from "./types.js";

export function register(): void {
  defineForm<Form7217, Form7217FilingInfo>("form-7217", {
    bindings: {},
  });
}
