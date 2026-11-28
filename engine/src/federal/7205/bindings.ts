/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form7205FilingInfo } from "./filingInfo.js";
import type { Form7205 } from "./types.js";

export function register(): void {
  defineForm<Form7205, Form7205FilingInfo>("form-7205", {
    bindings: {},
  });
}
