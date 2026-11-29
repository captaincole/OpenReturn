/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8865ScheduleOInfo } from "./resolveInfo.js";

export const form8865ScheduleOSpec = makeFormSpec({
  formId: "form-8865-schedule-o",
  shortId: "8865-schedule-o",
  displayName: "Schedule O (Form 8865)",
  relativeDir: "federal/8865-schedule-o",
  register,
  resolveInfo: resolve8865ScheduleOInfo,
});
