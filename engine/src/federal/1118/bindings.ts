/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form1118FilingInfo } from "./filingInfo.js";
import type { Form1118 } from "./types.js";

export function register(): void {
  defineForm<Form1118, Form1118FilingInfo>("form-1118", { bindings: {} });
}
