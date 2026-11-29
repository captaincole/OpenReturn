/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleEInfo } from "./resolveInfo.js";

export const scheduleESpec = makeFormSpec({
  formId: "schedule-e",
  shortId: "schedule-e",
  displayName: "Schedule E",
  relativeDir: "federal/schedule-e",
  register,
  resolveInfo: resolveScheduleEInfo,
});
