/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8854FilingInfo } from "./filingInfo.js";
import type { Form8854 } from "./types.js";

export function register(): void {
  defineForm<Form8854, Form8854FilingInfo>("form-8854", {
    bindings: {},
  });
}
