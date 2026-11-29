/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveSchedule1AInfo } from "./resolveInfo.js";

export const schedule1ASpec = makeFormSpec({
  formId: "schedule-1-a",
  shortId: "schedule-1-a",
  displayName: "Schedule 1-A",
  relativeDir: "federal/schedule-1-a",
  register,
  resolveInfo: resolveSchedule1AInfo,
});
