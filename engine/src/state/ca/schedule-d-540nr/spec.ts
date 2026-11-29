/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleD540NRInfo } from "./resolveInfo.js";

export const scheduleD540NRSpec = makeFormSpec({
  formId: "schedule-d-540nr",
  shortId: "schedule-d-540nr",
  displayName: "Schedule D (540NR)",
  relativeDir: "state/ca/schedule-d-540nr",
  register,
  resolveInfo: resolveScheduleD540NRInfo,
});
