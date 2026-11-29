/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8883FilingInfo } from "./filingInfo.js";
import type { Form8883 } from "./types.js";

export function register(): void {
  defineForm<Form8883, Form8883FilingInfo>("form-8883", {
    bindings: {},
  });
}
