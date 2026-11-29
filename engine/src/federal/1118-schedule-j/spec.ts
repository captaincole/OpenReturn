/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118ScheduleJInfo } from "./resolveInfo.js";

export const form1118ScheduleJSpec = makeFormSpec({
  formId: "form-1118-schedule-j",
  shortId: "1118-schedule-j",
  displayName: "Schedule J (Form 1118)",
  relativeDir: "federal/1118-schedule-j",
  register,
  resolveInfo: resolve1118ScheduleJInfo,
});
