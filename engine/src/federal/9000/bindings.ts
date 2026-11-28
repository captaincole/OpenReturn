/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form9000FilingInfo } from "./filingInfo.js";
import type { Form9000 } from "./types.js";

export function register(): void {
  defineForm<Form9000, Form9000FilingInfo>("form-9000", {
    bindings: {},
  });
}
