/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8925FilingInfo } from "./filingInfo.js";
import type { Form8925 } from "./types.js";

export function register(): void {
  defineForm<Form8925, Form8925FilingInfo>("form-8925", {
    bindings: {},
  });
}
