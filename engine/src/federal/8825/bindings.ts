/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8825FilingInfo } from "./filingInfo.js";
import type { Form8825 } from "./types.js";

export function register(): void {
  defineForm<Form8825, Form8825FilingInfo>("form-8825", {
    bindings: {},
  });
}
