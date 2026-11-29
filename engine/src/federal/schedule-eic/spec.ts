/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleEICInfo } from "./resolveInfo.js";

export const scheduleEICSpec = makeFormSpec({
  formId: "schedule-eic",
  shortId: "schedule-eic",
  displayName: "Schedule EIC",
  relativeDir: "federal/schedule-eic",
  register,
  resolveInfo: resolveScheduleEICInfo,
});
