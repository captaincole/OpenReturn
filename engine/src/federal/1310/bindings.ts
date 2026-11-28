/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1310FilingInfo } from "./filingInfo.js";
import type { Form1310 } from "./types.js";

export function register(): void {
  defineForm<Form1310, Form1310FilingInfo>("form-1310", {
    bindings: {},
  });
}
