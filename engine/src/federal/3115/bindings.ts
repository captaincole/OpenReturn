/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form3115FilingInfo } from "./filingInfo.js";
import type { Form3115 } from "./types.js";

export function register(): void {
  defineForm<Form3115, Form3115FilingInfo>("form-3115", {
    bindings: {},
  });
}
