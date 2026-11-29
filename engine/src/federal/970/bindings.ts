/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form970FilingInfo } from "./filingInfo.js";
import type { Form970 } from "./types.js";

export function register(): void {
  defineForm<Form970, Form970FilingInfo>("form-970", {
    bindings: {},
  });
}
