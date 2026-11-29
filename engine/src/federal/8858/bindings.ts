/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8858FilingInfo } from "./filingInfo.js";
import type { Form8858 } from "./types.js";

export function register(): void {
  defineForm<Form8858, Form8858FilingInfo>("form-8858", { bindings: {} });
}
