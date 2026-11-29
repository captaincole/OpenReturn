/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8689FilingInfo } from "./filingInfo.js";
import type { Form8689 } from "./types.js";

export function register(): void {
  defineForm<Form8689, Form8689FilingInfo>("form-8689", {
    bindings: {},
  });
}
