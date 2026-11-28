/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8873FilingInfo } from "./filingInfo.js";
import type { Form8873 } from "./types.js";

export function register(): void {
  defineForm<Form8873, Form8873FilingInfo>("form-8873", {
    bindings: {},
  });
}
