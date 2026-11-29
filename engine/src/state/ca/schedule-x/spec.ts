/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleXInfo } from "./resolveInfo.js";

export const scheduleXSpec = makeFormSpec({
  formId: "schedule-x",
  shortId: "schedule-x",
  displayName: "Schedule X",
  relativeDir: "state/ca/schedule-x",
  register,
  resolveInfo: resolveScheduleXInfo,
});
