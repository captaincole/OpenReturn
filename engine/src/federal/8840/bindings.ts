/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8840FilingInfo } from "./filingInfo.js";
import type { Form8840 } from "./types.js";

export function register(): void {
  defineForm<Form8840, Form8840FilingInfo>("form-8840", {
    bindings: {},
  });
}
