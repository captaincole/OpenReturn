/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form8866FilingInfo } from "./filingInfo.js";
import type { Form8866 } from "./types.js";

export function register(): void {
  defineForm<Form8866, Form8866FilingInfo>("form-8866", {
    bindings: {},
  });
}
