/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve5471ScheduleQInfo } from "./resolveInfo.js";

export const form5471ScheduleQSpec = makeFormSpec({
  formId: "form-5471-schedule-q",
  shortId: "5471-schedule-q",
  displayName: "Schedule Q (Form 5471)",
  relativeDir: "federal/5471-schedule-q",
  register,
  resolveInfo: resolve5471ScheduleQInfo,
});
