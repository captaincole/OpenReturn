/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import type { ScheduleLepFilingInfo } from "./filingInfo.js";
import type { ScheduleLep } from "./types.js";

export function register(): void {
  defineForm<ScheduleLep, ScheduleLepFilingInfo>("schedule-lep", {
    bindings: {},
  });
}
