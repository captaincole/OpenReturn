/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8594FilingInfo } from "./filingInfo.js";
import type { Form8594 } from "./types.js";

export function register(): void {
  defineForm<Form8594, Form8594FilingInfo>("form-8594", {
    bindings: {},
  });
}
