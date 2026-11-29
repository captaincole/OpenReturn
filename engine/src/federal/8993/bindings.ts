/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8993FilingInfo } from "./filingInfo.js";
import type { Form8993 } from "./types.js";

export function register(): void {
  defineForm<Form8993, Form8993FilingInfo>("form-8993", { bindings: {} });
}
