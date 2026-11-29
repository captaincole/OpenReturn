/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolveScheduleAInfo } from "./resolveInfo.js";

export const scheduleASpec = makeFormSpec({
  formId: "schedule-a",
  shortId: "schedule-a",
  displayName: "Schedule A",
  relativeDir: "federal/schedule-a",
  register,
  resolveInfo: resolveScheduleAInfo,
});
