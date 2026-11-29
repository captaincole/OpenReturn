/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118ScheduleIInfo } from "./resolveInfo.js";

export const form1118ScheduleISpec = makeFormSpec({
  formId: "form-1118-schedule-i",
  shortId: "1118-schedule-i",
  displayName: "Schedule I (Form 1118)",
  relativeDir: "federal/1118-schedule-i",
  register,
  resolveInfo: resolve1118ScheduleIInfo,
});
