/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve1118ScheduleLInfo } from "./resolveInfo.js";

export const form1118ScheduleLSpec = makeFormSpec({
  formId: "form-1118-schedule-l",
  shortId: "1118-schedule-l",
  displayName: "Schedule L (Form 1118)",
  relativeDir: "federal/1118-schedule-l",
  register,
  resolveInfo: resolve1118ScheduleLInfo,
});
