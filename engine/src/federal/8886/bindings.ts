/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8886FilingInfo } from "./filingInfo.js";
import type { Form8886 } from "./types.js";

export function register(): void {
  defineForm<Form8886, Form8886FilingInfo>("form-8886", {
    bindings: {},
  });
}
