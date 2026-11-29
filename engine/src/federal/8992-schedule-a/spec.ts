/* The registry entry of this form, declared in its own folder: index.ts of the jurisdiction lists it. */

import { makeFormSpec } from "../../formSpec.js";
import { register } from "./bindings.js";
import { resolve8992ScheduleAInfo } from "./resolveInfo.js";

export const form8992ScheduleASpec = makeFormSpec({
  formId: "form-8992-schedule-a",
  shortId: "8992-schedule-a",
  displayName: "Schedule A (Form 8992)",
  relativeDir: "federal/8992-schedule-a",
  register,
  resolveInfo: resolve8992ScheduleAInfo,
});
