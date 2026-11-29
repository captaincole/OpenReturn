/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { resolveSchedule2Info } from "../../filingInfoResolvers.js";
import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";

// Schedules 1–3 have no instructions sidecar: the IRS prints them in the 1040 booklet.
export const schedule2Spec = makeFormSpec({
  formId: "schedule-2",
  shortId: "schedule-2",
  displayName: "Schedule 2",
  relativeDir: "federal/schedule-2",
  register,
  resolveInfo: resolveSchedule2Info,
});
