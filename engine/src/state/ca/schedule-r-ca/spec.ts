/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleRCaInfo } from "./resolveInfo.js";

export const scheduleRCaSpec = makeFormSpec({
  formId: "schedule-r-ca",
  shortId: "schedule-r-ca",
  displayName: "Schedule R (California)",
  relativeDir: "state/ca/schedule-r-ca",
  register,
  resolveInfo: resolveScheduleRCaInfo,
});
