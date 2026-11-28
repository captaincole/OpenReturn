/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8867FilingInfo } from "./filingInfo.js";
import type { Form8867 } from "./types.js";

export function register(): void {
  defineForm<Form8867, Form8867FilingInfo>("form-8867", {
    bindings: {},
  });
}
