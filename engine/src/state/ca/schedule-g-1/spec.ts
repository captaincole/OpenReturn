/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleG1Info } from "./resolveInfo.js";

export const scheduleG1Spec = makeFormSpec({
  formId: "schedule-g-1",
  shortId: "schedule-g-1",
  displayName: "Schedule G-1",
  relativeDir: "state/ca/schedule-g-1",
  register,
  resolveInfo: resolveScheduleG1Info,
});
