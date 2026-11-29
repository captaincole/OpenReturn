/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8865ScheduleHInfo } from "./resolveInfo.js";

export const form8865ScheduleHSpec = makeFormSpec({
  formId: "form-8865-schedule-h",
  shortId: "8865-schedule-h",
  displayName: "Schedule H (Form 8865)",
  relativeDir: "federal/8865-schedule-h",
  register,
  resolveInfo: resolve8865ScheduleHInfo,
});
