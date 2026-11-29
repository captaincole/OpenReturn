/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form5713FilingInfo } from "./filingInfo.js";
import type { Form5713 } from "./types.js";

export function register(): void {
  defineForm<Form5713, Form5713FilingInfo>("form-5713", { bindings: {} });
}
