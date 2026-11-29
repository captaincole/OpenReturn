/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { FormTTimberFilingInfo } from "./filingInfo.js";
import type { FormTTimber } from "./types.js";

export function register(): void {
  defineForm<FormTTimber, FormTTimberFilingInfo>("form-t-timber", {
    bindings: {},
  });
}
