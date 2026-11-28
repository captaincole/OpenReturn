/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8990FilingInfo } from "./filingInfo.js";
import type { Form8990 } from "./types.js";

export function register(): void {
  defineForm<Form8990, Form8990FilingInfo>("form-8990", {
    bindings: {},
  });
}
