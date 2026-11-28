/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8275FilingInfo } from "./filingInfo.js";
import type { Form8275 } from "./types.js";

export function register(): void {
  defineForm<Form8275, Form8275FilingInfo>("form-8275", {
    bindings: {},
  });
}
