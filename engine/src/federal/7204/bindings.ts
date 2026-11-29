/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form7204FilingInfo } from "./filingInfo.js";
import type { Form7204 } from "./types.js";

export function register(): void {
  defineForm<Form7204, Form7204FilingInfo>("form-7204", {
    bindings: {},
  });
}
