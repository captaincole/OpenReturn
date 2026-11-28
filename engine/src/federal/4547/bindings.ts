/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form4547FilingInfo } from "./filingInfo.js";
import type { Form4547 } from "./types.js";

export function register(): void {
  defineForm<Form4547, Form4547FilingInfo>("form-4547", {
    bindings: {},
  });
}
