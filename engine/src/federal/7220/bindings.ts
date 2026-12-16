/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { Form7220FilingInfo } from "./filingInfo.js";
import type { Form7220 } from "./types.js";

export function register(): void {
  defineForm<Form7220, Form7220FilingInfo>("form-7220", { bindings: {} });
}
