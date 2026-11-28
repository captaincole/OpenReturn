/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8082FilingInfo } from "./filingInfo.js";
import type { Form8082 } from "./types.js";

export function register(): void {
  defineForm<Form8082, Form8082FilingInfo>("form-8082", {
    bindings: {},
  });
}
