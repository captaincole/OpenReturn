/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5074FilingInfo } from "./filingInfo.js";
import type { Form5074 } from "./types.js";

export function register(): void {
  defineForm<Form5074, Form5074FilingInfo>("form-5074", {
    bindings: {},
  });
}
