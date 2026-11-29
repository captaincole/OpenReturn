/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8838PFilingInfo } from "./filingInfo.js";
import type { Form8838P } from "./types.js";

export function register(): void {
  defineForm<Form8838P, Form8838PFilingInfo>("form-8838-p", {
    bindings: {},
  });
}
