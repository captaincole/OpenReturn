/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8275RFilingInfo } from "./filingInfo.js";
import type { Form8275R } from "./types.js";

export function register(): void {
  defineForm<Form8275R, Form8275RFilingInfo>("form-8275-r", {
    bindings: {},
  });
}
