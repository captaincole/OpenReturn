/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleJInfo } from "./resolveInfo.js";

export const scheduleJSpec = makeFormSpec({
  formId: "schedule-j",
  shortId: "schedule-j",
  displayName: "Schedule J",
  relativeDir: "federal/schedule-j",
  register,
  resolveInfo: resolveScheduleJInfo,
});
