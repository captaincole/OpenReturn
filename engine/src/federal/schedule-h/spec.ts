/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleHInfo } from "./resolveInfo.js";

export const scheduleHSpec = makeFormSpec({
  formId: "schedule-h",
  shortId: "schedule-h",
  displayName: "Schedule H",
  relativeDir: "federal/schedule-h",
  register,
  resolveInfo: resolveScheduleHInfo,
});
