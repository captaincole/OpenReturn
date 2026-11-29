/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8843FilingInfo } from "./filingInfo.js";
import type { Form8843 } from "./types.js";

export function register(): void {
  defineForm<Form8843, Form8843FilingInfo>("form-8843", {
    bindings: {},
  });
}
