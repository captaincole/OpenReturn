/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../../defineForm.js";
import type { ScheduleRdpFilingInfo } from "./filingInfo.js";
import type { ScheduleRdp } from "./types.js";

export function register(): void {
  defineForm<ScheduleRdp, ScheduleRdpFilingInfo>("schedule-rdp", { bindings: {} });
}
