/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118ScheduleKInfo } from "./resolveInfo.js";

export const form1118ScheduleKSpec = makeFormSpec({
  formId: "form-1118-schedule-k",
  shortId: "1118-schedule-k",
  displayName: "Schedule K (Form 1118)",
  relativeDir: "federal/1118-schedule-k",
  register,
  resolveInfo: resolve1118ScheduleKInfo,
});
