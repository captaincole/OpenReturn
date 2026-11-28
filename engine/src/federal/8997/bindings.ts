/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8997FilingInfo } from "./filingInfo.js";
import type { Form8997 } from "./types.js";

export function register(): void {
  defineForm<Form8997, Form8997FilingInfo>("form-8997", {
    bindings: {},
  });
}
