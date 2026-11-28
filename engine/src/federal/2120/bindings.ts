/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form2120FilingInfo } from "./filingInfo.js";
import type { Form2120 } from "./types.js";

export function register(): void {
  defineForm<Form2120, Form2120FilingInfo>("form-2120", {
    bindings: {},
  });
}
