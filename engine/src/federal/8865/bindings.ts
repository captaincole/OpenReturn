/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8865FilingInfo } from "./filingInfo.js";
import type { Form8865 } from "./types.js";

export function register(): void {
  defineForm<Form8865, Form8865FilingInfo>("form-8865", { bindings: {} });
}
